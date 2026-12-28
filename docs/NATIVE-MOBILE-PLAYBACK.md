# Native mobile media import and playback

HOMEBOOK's mobile library uses the Expo SDK 57 document picker to let the user
choose a video explicitly. The selected file is copied into the app's persistent
document directory; the source file is not modified.

The native player uses `expo-video` with platform controls, fullscreen and
picture-in-picture support where the operating system allows them. Playback
position is saved to the existing media history store and restored on reopen.

The web and Electron implementation remains in the existing platform-neutral
files and is selected by Expo's platform resolver. The native-specific files
are `file-storage.native.ts` and `local-video-player.native.tsx`.

This milestone provides local-file playback only. It does not enable Bilibili
stream extraction, remote streaming, or downloads from third-party providers.
Expo Go supports these modules for device testing; EAS standalone builds are
still required to test production packaging and updates.
