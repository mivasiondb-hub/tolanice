import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/apiClient';
import { toast } from 'sonner';

// Upload single file
export const useUploadFile = () => {
  return useMutation({
    mutationFn: (file: File) => apiClient.uploadFile(file),
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to upload file');
    },
  });
};

// Upload multiple files
export const useUploadFiles = () => {
  return useMutation({
    mutationFn: (files: File[]) => apiClient.uploadFiles(files),
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to upload files');
    },
  });
};
