import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Upload as UploadIcon, FileText, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select a file first");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);

    try {
      const response = await axios.post(`${API}/upload`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      toast.success(`Successfully uploaded ${response.data.transactions_count} transactions!`);
      setUploadSuccess(true);
      setTimeout(() => {
        navigate("/");
      }, 2000);
    } catch (error) {
      console.error("Error uploading file:", error);
      toast.error(error.response?.data?.detail || "Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-[#1A3C34] mb-2">Upload Statement</h1>
        <p className="text-slate-600">Upload your ICICI bank statement to analyze expenses</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 p-8 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        {!uploadSuccess ? (
          <>
            <div
              data-testid="upload-dropzone"
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`upload-zone ${
                dragActive ? "drag-active" : ""
              } rounded-xl p-12 text-center cursor-pointer`}
              onClick={() => document.getElementById("file-input").click()}
            >
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-[#F2F4F1] flex items-center justify-center mb-6">
                  {file ? (
                    <FileText className="w-10 h-10 text-[#1A3C34]" />
                  ) : (
                    <UploadIcon className="w-10 h-10 text-[#1A3C34]" />
                  )}
                </div>
                {file ? (
                  <>
                    <p className="text-lg font-semibold text-[#1A3C34] mb-2">{file.name}</p>
                    <p className="text-sm text-slate-500 mb-4">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-lg font-semibold text-[#1A3C34] mb-2">
                      Drag & drop your statement here
                    </p>
                    <p className="text-sm text-slate-500 mb-4">or click to browse files</p>
                  </>
                )}
                <p className="text-xs text-slate-400">
                  Supports: .numbers, .csv, .xlsx files
                </p>
              </div>
            </div>

            <input
              id="file-input"
              data-testid="file-input"
              type="file"
              accept=".numbers,.csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
            />

            {file && (
              <div className="mt-6 flex gap-4 justify-center">
                <Button
                  data-testid="clear-file-btn"
                  onClick={() => setFile(null)}
                  variant="outline"
                  className="border border-slate-200 bg-transparent hover:bg-slate-50 text-slate-900 px-6 py-2 rounded-md"
                >
                  Clear
                </Button>
                <Button
                  data-testid="upload-file-btn"
                  onClick={handleUpload}
                  disabled={uploading}
                  className="bg-[#1A3C34] hover:bg-[#1A3C34]/90 text-white px-6 py-2 rounded-md font-medium"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    "Upload & Analyze"
                  )}
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-[#1A3C34] mb-2">Upload Successful!</h3>
            <p className="text-slate-600 mb-4">Your transactions have been imported successfully</p>
            <p className="text-sm text-slate-500">Redirecting to dashboard...</p>
          </div>
        )}
      </div>

      <div className="mt-8 bg-blue-50 border border-blue-100 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="font-semibold text-blue-900 mb-2">Supported Formats</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• <strong>.numbers</strong> - Apple Numbers format</li>
              <li>• <strong>.csv</strong> - Comma-separated values</li>
              <li>• <strong>.xlsx/.xls</strong> - Microsoft Excel format</li>
            </ul>
            <p className="text-sm text-blue-700 mt-3">
              Make sure your statement contains columns: Transaction Date, Transaction Remarks, Withdrawal Amount, Balance
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
