import { useEffect } from 'react';
import { Download, ExternalLink, X } from 'lucide-react';
import { PROFILE, RESUME_URL } from '../data/portfolio';

interface ResumeModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ResumeModal({ open, onClose }: ResumeModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/60 p-4 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${PROFILE.name} resume preview`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[86vh] rounded-2xl bg-white border border-[#E4E7EC] shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#E4E7EC]">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#111318] truncate">
              {PROFILE.name} — Curriculum Vitae
            </h2>
            <p className="text-xs text-[#6B7280] truncate">
              LJ Institute of Engineering and Technology · B.E. Computer Engineering
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={RESUME_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E4E7EC] bg-white text-[#111318] hover:bg-[#F1F3F6] transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open PDF
            </a>
            <a
              href={RESUME_URL}
              download="Sarhankhan_Pathan_CV.pdf"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </a>
            <button
              onClick={onClose}
              aria-label="Close resume viewer"
              className="p-1.5 rounded-lg text-[#4B5563] hover:text-[#111318] hover:bg-[#F1F3F6] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 bg-[#F1F3F6]">
          <iframe
            src={RESUME_URL}
            title={`${PROFILE.name} Resume PDF`}
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
