
declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

// These are expected to be available in the environment.
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const API_KEY = process.env.API_KEY || ''; 
const SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email'
].join(' ');

let tokenClient: any;
let accessToken: string | null = null;
let pickerInited = false;
let gisInited = false;

export interface GoogleUser {
  name: string;
  email: string;
  picture: string;
}

/**
 * Checks if the Drive client is theoretically ready to try.
 */
export const isDriveConfigured = !!CLIENT_ID;

/**
 * Initializes Google API Client and Identity Services.
 * Retries if scripts are still loading.
 */
export const initGoogleDrive = async () => {
    if (pickerInited && gisInited) return;

    return Promise.all([
        new Promise<void>((resolve, reject) => {
            let attempts = 0;
            const checkGapi = setInterval(() => {
                if (window.gapi) {
                    clearInterval(checkGapi);
                    window.gapi.load('picker', () => {
                        pickerInited = true;
                        resolve();
                    });
                }
                if (attempts++ > 60) {
                    clearInterval(checkGapi);
                    reject(new Error("Google Picker API timed out. Please check your internet connection."));
                }
            }, 100);
        }),
        new Promise<void>((resolve, reject) => {
            let attempts = 0;
            const checkGis = setInterval(() => {
                if (window.google?.accounts?.oauth2) {
                    clearInterval(checkGis);
                    tokenClient = window.google.accounts.oauth2.initTokenClient({
                        client_id: CLIENT_ID,
                        scope: SCOPES,
                        callback: (tokenResponse: any) => {
                            if (tokenResponse.error !== undefined) {
                                console.error("GIS Error:", tokenResponse.error);
                            }
                            accessToken = tokenResponse.access_token;
                        },
                    });
                    gisInited = true;
                    resolve();
                }
                if (attempts++ > 60) {
                    clearInterval(checkGis);
                    reject(new Error("Google Identity Services failed to load."));
                }
            }, 100);
        })
    ]);
};

/**
 * Triggers the Google Login flow.
 */
export const loginToGoogle = (): Promise<GoogleUser> => {
    return new Promise(async (resolve, reject) => {
        if (!CLIENT_ID) {
            reject(new Error("Google Drive requires a Client ID. Please set GOOGLE_CLIENT_ID in your environment."));
            return;
        }

        try {
            await initGoogleDrive();
            
            tokenClient.callback = async (resp: any) => {
                if (resp.error) {
                    reject(new Error(`Login failed: ${resp.error}`));
                    return;
                }
                accessToken = resp.access_token;
                try {
                    const profile = await fetchUserProfile();
                    resolve(profile);
                } catch (e) {
                    reject(new Error("Authenticated, but profile fetch failed."));
                }
            };
            
            tokenClient.requestAccessToken({ prompt: 'consent' });
        } catch (e: any) {
            reject(e);
        }
    });
};

/**
 * Clears the session.
 */
export const logoutFromGoogle = () => {
    if (accessToken && window.google?.accounts?.oauth2) {
        try {
            window.google.accounts.oauth2.revoke(accessToken, () => {
                accessToken = null;
            });
        } catch (e) {
            accessToken = null;
        }
    } else {
        accessToken = null;
    }
};

const fetchUserProfile = async (): Promise<GoogleUser> => {
    if (!accessToken) throw new Error("No access token.");
    const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
    });
    if (!response.ok) throw new Error("Failed to fetch Google profile.");
    const data = await response.json();
    return { name: data.name, email: data.email, picture: data.picture };
};

/**
 * Launches the Drive Picker.
 */
export const openDrivePicker = (): Promise<File | null> => {
    return new Promise(async (resolve, reject) => {
        if (!accessToken) {
            reject(new Error("Session expired. Please sign in again."));
            return;
        }

        try {
            const view = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS);
            view.setIncludeFolders(true);

            const picker = new window.google.picker.PickerBuilder()
                .addView(view)
                .setOAuthToken(accessToken)
                .setDeveloperKey(API_KEY)
                .setCallback(async (data: any) => {
                    if (data[window.google.picker.Response.ACTION] === window.google.picker.Action.PICKED) {
                        const doc = data[window.google.picker.Response.DOCUMENTS][0];
                        try {
                            const file = await downloadDriveFile(doc);
                            resolve(file);
                        } catch (e: any) {
                            reject(new Error(`Download Error: ${e.message}`));
                        }
                    } else if (data[window.google.picker.Response.ACTION] === window.google.picker.Action.CANCEL) {
                        resolve(null);
                    }
                })
                .build();
            picker.setVisible(true);
        } catch (e: any) {
            reject(new Error("Picker failed to initialize."));
        }
    });
};

const downloadDriveFile = async (doc: any): Promise<File> => {
    const fileId = doc.id;
    const name = doc.name;
    const mimeType = doc.mimeType;

    let url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
    if (mimeType.startsWith('application/vnd.google-apps')) {
        url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=application/pdf`;
    }

    const response = await fetch(url, { headers: { 'Authorization': `Bearer ${accessToken}` } });
    if (!response.ok) throw new Error(`Drive download failed (Status ${response.status})`);
    const blob = await response.blob();
    return new File([blob], name, { type: response.headers.get('Content-Type') || mimeType });
};
