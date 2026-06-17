const sanitizeFileName = (value: string) =>
  value
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\.+$/, '');

export const requestExportFileName = (defaultFileName: string) => {
  if (typeof window === 'undefined') {
    return defaultFileName;
  }

  const lastDot = defaultFileName.lastIndexOf('.');
  const defaultBaseName = lastDot > 0 ? defaultFileName.slice(0, lastDot) : defaultFileName;
  const extension = lastDot > 0 ? defaultFileName.slice(lastDot) : '';
  const response = window.prompt('Nombre del archivo', defaultBaseName);

  if (response === null) {
    return null;
  }

  const sanitizedBaseName = sanitizeFileName(response);
  if (!sanitizedBaseName) {
    return defaultFileName;
  }

  return `${sanitizedBaseName}${extension}`;
};
