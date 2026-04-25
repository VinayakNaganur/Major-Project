import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { scanAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const scanConfig = {
  ct: { label: 'CT Scan', color: 'from-purple-500 to-indigo-600', icon: '🧠', accent: 'purple' },
  mri: { label: 'MRI Scan', color: 'from-sky-500 to-teal-500', icon: '🔬', accent: 'sky' },
  xray: { label: 'X-Ray', color: 'from-teal-500 to-emerald-500', icon: '📡', accent: 'teal' },
};

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

const Upload = () => {
  const { type } = useParams();
  const navigate = useNavigate();
  const config = scanConfig[type] || scanConfig.ct;

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      const rejection = rejectedFiles[0];
      if (rejection.errors.some((e) => e.code === 'file-too-large')) {
        toast.error('File too large. Maximum size is 50MB.');
      } else if (rejection.errors.some((e) => e.code === 'file-invalid-type')) {
        toast.error('Invalid file type. Please upload .dcm or .jpg files.');
      }
      return;
    }

    const selectedFile = acceptedFiles[0];
    if (!selectedFile) return;

    setFile(selectedFile);

    // Preview for images
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(selectedFile);
    } else {
      // DICOM file - show placeholder
      setPreview('dicom');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'application/dicom': ['.dcm'],
      'application/octet-stream': ['.dcm'],
    },
    maxSize: MAX_FILE_SIZE,
    multiple: false,
  });

  const handleAnalyze = async () => {
    if (!file) {
      toast.error('Please select a file first');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('scan_type', config.label);

      const toastId = toast.loading('Uploading scan...');

      const res = await scanAPI.analyze(formData);
      toast.success('Scan uploaded! Analyzing...', { id: toastId });

      const analysisId = res.data.analysis_id || res.data.id;
      navigate(`/analyze/${analysisId}`);
    } catch (err) {
      const errMsg = err.response?.data?.detail || err.response?.data?.message || 'Upload failed.';
      toast.error(errMsg);
      
      // Navigate to demo mode ONLY if the backend is completely unreachable (Network Error)
      // Do not navigate to demo mode if the backend actively rejected the file (e.g. 400 Bad Request)
      if (!err.response || err.code === 'ERR_NETWORK') {
        navigate(`/analyze/demo-${Date.now()}`);
      }
    } finally {
      setUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    setPreview(null);
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="page-container pt-24">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${config.color} text-white text-4xl mb-4 shadow-lg`}>
            {config.icon}
          </div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">
            Upload {config.label}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            Upload your scan file for AI analysis. We accept .dcm and .jpg formats.
          </p>
        </div>

        {/* Dropzone */}
        {!file ? (
          <div
            {...getRootProps()}
            id="scan-dropzone"
            className={`
              relative border-2 border-dashed rounded-3xl p-12 text-center cursor-pointer transition-all duration-300
              ${isDragActive && !isDragReject ? 'border-sky-400 bg-sky-50 dark:bg-sky-900/20 scale-105' : ''}
              ${isDragReject ? 'border-red-400 bg-red-50 dark:bg-red-900/20' : ''}
              ${!isDragActive ? 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-sky-400 hover:bg-sky-50 dark:hover:bg-sky-900/10' : ''}
            `}
          >
            <input {...getInputProps()} id="file-input" />

            <div className="flex flex-col items-center gap-4">
              {isDragActive ? (
                <>
                  <div className="w-20 h-20 rounded-full bg-sky-100 dark:bg-sky-900/40 flex items-center justify-center animate-bounce">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <p className="text-xl font-semibold text-sky-600 dark:text-sky-400">Drop your file here!</p>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Drag & drop your scan
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                      or <span className="text-sky-600 dark:text-sky-400 font-medium">browse files</span>
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs font-medium">.DCM</span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs font-medium">.JPG</span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 text-xs">Max 50MB</span>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* File Preview */
          <div className="card p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">Selected File</h3>
              <button
                id="remove-file-btn"
                onClick={removeFile}
                className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Preview */}
            {preview === 'dicom' ? (
              <div className="w-full h-56 rounded-2xl bg-slate-900 flex items-center justify-center mb-4">
                <div className="text-center text-slate-400">
                  <div className="text-4xl mb-2">🔬</div>
                  <p className="text-sm">DICOM File Preview</p>
                  <p className="text-xs mt-1 opacity-60">{file.name}</p>
                </div>
              </div>
            ) : preview ? (
              <div className="w-full rounded-2xl overflow-hidden mb-4 bg-slate-900">
                <img
                  src={preview}
                  alt="Scan Preview"
                  className="w-full max-h-64 object-contain mx-auto"
                />
              </div>
            ) : null}

            {/* File Info */}
            <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-700">
              <div className="w-10 h-10 rounded-lg bg-sky-100 dark:bg-sky-900/40 flex items-center justify-center flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-sky-600 dark:text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{file.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{formatFileSize(file.size)}</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        )}

        {/* File validation note */}
        <div className="mt-4 p-4 rounded-xl bg-sky-50 dark:bg-sky-900/20 border border-sky-100 dark:border-sky-800/40 flex items-start gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-sky-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-sky-700 dark:text-sky-300">
            Your scan is processed securely and is never shared without your consent. Analysis typically takes 15–30 seconds.
          </p>
        </div>

        {/* Analyze Button */}
        <button
          id="analyze-btn"
          onClick={handleAnalyze}
          disabled={!file || uploading}
          className={`w-full mt-6 py-4 rounded-2xl font-bold text-base text-white transition-all duration-300
            bg-gradient-to-r ${config.color} shadow-lg hover:shadow-xl hover:scale-105
            disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-lg
            flex items-center justify-center gap-3`}
        >
          {uploading ? (
            <>
              <LoadingSpinner size="sm" />
              Uploading & Analyzing...
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Analyze Scan
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Upload;
