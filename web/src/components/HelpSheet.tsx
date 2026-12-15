import { useEffect, useRef } from 'react';
import { IconClose } from './icons';

interface HelpSheetProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: 'Source',
    text: 'الكاميرا بتفتح محليًا، أو اختار ملف فيديو من جهازك — الاتنين بيمشّوا في نفس الخطوات. مفيش frame بيتبعت لأي سيرفر.',
  },
  {
    title: 'Background',
    text: 'اضغط Capture background (أو B) واخرج من الكادر ٣ ثواني. البرنامج بياخد متوسط ٣٠ لقطة للمكان الفاضي.',
  },
  {
    title: 'Color',
    text: 'ارفع القماشة بأي لون، واضغط عليها في الصورة، أو C ياخد اللون اللي في نص الشاشة. القماشة هي اللي بتختفي.',
  },
  {
    title: 'Mode',
    text: '1 = Cloak · 2 = Clones · 3 = Fading Clones · 4 = Cloak + Clones. الكلونات بتتحط كل ٢.٥ ثانية وبحد أقصى ٥.',
  },
];

const KEYS = [
  ['B', 'Capture background'],
  ['C', 'Color from the centre'],
  ['1 – 4', 'Mode'],
  ['X', 'Clear clones'],
  ['Esc', 'Close panels'],
  ['?', 'This panel'],
];

export function HelpSheet({ open, onClose }: HelpSheetProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="How it works" onClick={onClose}>
      <div className="sheet__panel" onClick={(event) => event.stopPropagation()}>
        <div className="sheet__head">
          <h2 className="sheet__title">How it works</h2>
          <button ref={closeRef} type="button" className="iconbtn" onClick={onClose} aria-label="Close">
            <IconClose />
          </button>
        </div>

        <ol className="sheet__steps">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="sheet__num">{index + 1}</span>
              <div>
                <p className="sheet__step-title">{step.title}</p>
                <p className="sheet__step-text">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <h3 className="sheet__subtitle">Keyboard</h3>
        <ul className="sheet__keys">
          {KEYS.map(([key, label]) => (
            <li key={key}>
              <kbd>{key}</kbd>
              <span>{label}</span>
            </li>
          ))}
        </ul>

        <p className="sheet__foot">
          الخوارزمية هي نفسها في <code>parts/</code> — عشر خطوات بترتيب تنفيذها، من الخلفية لحد الشاشة.
        </p>
      </div>
    </div>
  );
}
