import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';

export type StoredMediaFile = {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uri: string;
};

function createId(): string {
  return `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function getTitle(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

function getExtension(fileName: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase();
  return extension && /^[a-z0-9]{1,8}$/.test(extension) ? extension : 'mp4';
}

export async function importMediaFile(): Promise<StoredMediaFile | null> {
  const selection = await DocumentPicker.getDocumentAsync({
    type: 'video/*',
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (selection.canceled || !selection.assets[0]) return null;

  const asset = selection.assets[0];
  const id = createId();
  const fileName = asset.name || `video-${id}.mp4`;
  const directory = FileSystem.documentDirectory;

  if (!directory) {
    throw new Error('Persistent app storage is unavailable on this device.');
  }

  const destination = `${directory}homebook-media/`;
  const directoryInfo = await FileSystem.getInfoAsync(destination);
  if (!directoryInfo.exists) {
    await FileSystem.makeDirectoryAsync(destination, { intermediates: true });
  }

  const storedUri = `${destination}${id}.${getExtension(fileName)}`;
  await FileSystem.copyAsync({ from: asset.uri, to: storedUri });

  const info = await FileSystem.getInfoAsync(storedUri);
  if (!info.exists || info.isDirectory) {
    throw new Error('The selected video could not be saved to HOMEBOOK storage.');
  }

  return {
    id,
    title: getTitle(fileName) || fileName,
    fileName,
    mimeType: asset.mimeType || 'video/mp4',
    sizeBytes: info.size ?? asset.size ?? 0,
    uri: storedUri,
  };
}

export async function resolveMediaUri(uri: string): Promise<string> {
  if (!uri.startsWith('file://')) {
    throw new Error('This library item is not stored as a local mobile video.');
  }

  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists || info.isDirectory) {
    throw new Error('The saved video file is missing from this device.');
  }

  return uri;
}
