export {};

type HomebookUpdateStatus = {
  status: string;
  message: string;
  version?: string;
  releaseName?: string;
  releaseDate?: string;
};

declare global {
  interface Window {
    homebookDesktop?: {
      platform: 'desktop';

      importMedia: () => Promise<{
        id: string;
        title: string;
        fileName: string;
        mimeType: string;
        sizeBytes: number;
        uri: string;
      } | null>;

      scanMedia: (
        onProgress: (progress: {
          drives: string[];
          scannedDirectories: number;
          skippedDirectories: number;
          foundVideos: number;
          currentPath: string;
        }) => void,
      ) => Promise<{
        cancelled: boolean;
        drives: string[];
        media: {
          id: string;
          title: string;
          fileName: string;
          mimeType: string;
          sizeBytes: number;
          modifiedAt: number;
          uri: string;
        }[];
        scannedDirectories: number;
        skippedDirectories: number;
      }>;

      cancelMediaScan: () => Promise<boolean>;

      startDownload: (payload: { url: string; fileName?: string }) => Promise<{
        cancelled?: boolean;
        id?: string;
        fileName?: string;
        savePath?: string;
      }>;
      cancelDownload: (id: string) => Promise<boolean>;
      onDownloadProgress: (callback: (progress: {
        id: string;
        fileName: string;
        receivedBytes: number;
        totalBytes: number;
        state: string;
        savePath?: string;
      }) => void) => () => void;

      getUpdateStatus: () => Promise<HomebookUpdateStatus>;
      checkForUpdates: () => Promise<HomebookUpdateStatus>;
      installUpdate: () => Promise<boolean>;
      onUpdateStatus: (callback: (status: HomebookUpdateStatus) => void) => () => void;
    };
  }
}
