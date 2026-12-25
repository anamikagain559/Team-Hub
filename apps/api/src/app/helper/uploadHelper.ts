import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import config from '../../config';
import { AppError } from '../shared/AppError';
import { ICloudinaryResponse, IUploadFile } from '../types/file';

cloudinary.config({
  cloud_name: config.cloudinary.cloud_name,
  api_key: config.cloudinary.api_key,
  api_secret: config.cloudinary.api_secret,
});

// Keep uploads in memory: no temp files on disk (works on Windows, Vercel & serverless)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
});

const uploadToCloudinary = async (
  file: IUploadFile
): Promise<ICloudinaryResponse | undefined> => {
  if (!file?.buffer) {
    throw AppError.badRequest('No file data received for upload');
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'auto', folder: 'teamhub-attachments' },
      (error: any, result: any) => {
        if (error) {
          reject(error);
        } else {
          resolve(result as ICloudinaryResponse);
        }
      }
    );
    stream.end(file.buffer);
  });
};

export const FileUploadHelper = {
  uploadToCloudinary,
  upload,
};
