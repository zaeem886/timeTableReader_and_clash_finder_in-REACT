import { useRef, useCallback, useState } from 'react';
import * as XLSX from 'xlsx';

export { XLSX };

export function useFileParser() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const parseFile = useCallback((file: File): Promise<any[]> => {
    setIsLoading(true);
    setError('');

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (event) => {
        try {
          const data = new Uint8Array(event.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheet = workbook.Sheets[workbook.SheetNames[0]];
          const json = XLSX.utils.sheet_to_json(sheet);

          setIsLoading(false);
          resolve(json as any[]);
        } catch {
          setIsLoading(false);
          setError('Failed to parse file');
          reject(new Error('Parse error'));
        }
      };

      reader.onerror = () => {
        setIsLoading(false);
        setError('Failed to read file');
        reject(new Error('Read error'));
      };

      reader.readAsArrayBuffer(file);
    });
  }, []);

  const parseFileAsWorkbook = useCallback((file: File): Promise<any> => {
    setIsLoading(true);
    setError('');

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (event) => {
        try {
          const data = new Uint8Array(event.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });

          setIsLoading(false);
          resolve(workbook);
        } catch {
          setIsLoading(false);
          setError('Failed to parse file');
          reject(new Error('Parse error'));
        }
      };

      reader.onerror = () => {
        setIsLoading(false);
        setError('Failed to read file');
        reject(new Error('Read error'));
      };

      reader.readAsArrayBuffer(file);
    });
  }, []);

  const triggerFileSelect = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return { fileInputRef, isLoading, error, parseFile, parseFileAsWorkbook, triggerFileSelect };
}
