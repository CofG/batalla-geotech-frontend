export interface UploadedDocumentResult {
  fileName: string;
  fileSize: string;
  fileUrl: string;
  storageProvider: 'local' | 'google_drive';
}

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo seleccionado.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Convierte el archivo adjunto en Data URL persistente para enviarlo al backend
 * y permitir su previsualización/descarga desde el expediente en PostgreSQL.
 */
export async function uploadDocumentToStorage(file: File): Promise<UploadedDocumentResult> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `El archivo "${file.name}" supera el límite máximo permitido de 6 MB.`
    );
  }

  const sizeInMb = file.size / (1024 * 1024);
  const formattedSize =
    sizeInMb >= 0.1
      ? `${sizeInMb.toFixed(1)} MB`
      : `${Math.max(1, Math.round(file.size / 1024))} KB`;

  const dataUrl = await readFileAsDataUrl(file);

  return {
    fileName: file.name,
    fileSize: formattedSize,
    fileUrl: dataUrl,
    storageProvider: 'local',
  };
}
