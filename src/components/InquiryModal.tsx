import { useState, type FormEvent } from 'react';
import { X, Check } from 'lucide-react';

interface InquiryModalProps {
  open: boolean;
  onClose: () => void;
}

export default function InquiryModal({ open, onClose }: InquiryModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const cleanedPhone = phone.replace(/[\s-]/g, '');

    if (!trimmedName) {
      setError('Нэрээ оруулна уу.');
      return;
    }
    if (!/^\+?\d{8,12}$/.test(cleanedPhone)) {
      setError('Зөв утасны дугаар оруулна уу.');
      return;
    }

    setError('');
    setSubmitted(true);
  };

  const handleClose = () => {
    setSubmitted(false);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md luxury-glass luxury-glass-shine rounded-xl p-6 md:p-8 text-[#F3F1EC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-[#C8A977] tracking-wide mb-1">
              Vision Park
            </p>
            <h2
              id="inquiry-modal-title"
              className="font-display text-3xl font-medium text-[#F3F1EC]"
            >
              Холбоо барих
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Хаах"
            className="p-2 rounded-lg text-[#F3F1EC]/60 hover:text-[#F3F1EC] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center">
            <div className="w-11 h-11 rounded-full bg-[#C8A977] text-[#0B0D0E] flex items-center justify-center mx-auto mb-4">
              <Check className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-2xl font-medium text-[#F3F1EC] mb-2">
              Хүсэлт бүртгэгдлээ
            </h3>
            <p className="text-sm text-[#F3F1EC]/70 mb-6">
              Төслийн танилцуулга болон урьдчилсан мэдээллийг тантай холбогдож хүргэх болно.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-3 px-5 rounded-lg bg-[#C8A977] text-[#0B0D0E] text-sm font-semibold hover:bg-[#D7BA8C] transition-colors cursor-pointer"
            >
              Хаах
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <p className="text-sm text-[#F3F1EC]/70">
              Та мэдээллээ үлдээнэ үү, бид танд төслийн танилцуулгыг хүргэнэ.
            </p>

            <div>
              <label
                htmlFor="inquiry-name"
                className="block text-xs font-medium text-[#F3F1EC]/75 mb-1.5"
              >
                Таны нэр
              </label>
              <input
                id="inquiry-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Овог, нэр"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D0E] border border-white/15 text-sm text-[#F3F1EC] placeholder:text-[#F3F1EC]/35 focus:outline-none focus:border-[#C8A977]"
              />
            </div>

            <div>
              <label
                htmlFor="inquiry-phone"
                className="block text-xs font-medium text-[#F3F1EC]/75 mb-1.5"
              >
                Утасны дугаар
              </label>
              <input
                id="inquiry-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9900 0000"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D0E] border border-white/15 text-sm text-[#F3F1EC] placeholder:text-[#F3F1EC]/35 focus:outline-none focus:border-[#C8A977] tabular-nums"
              />
            </div>

            {error && (
              <p className="text-xs text-red-400" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 px-5 rounded-lg bg-[#C8A977] text-[#0B0D0E] text-sm font-semibold hover:bg-[#D7BA8C] transition-colors cursor-pointer"
            >
              Илгээх
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
