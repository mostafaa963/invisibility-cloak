import { useEffect, useRef } from 'react';
import { IconClose } from './icons';

interface HelpSheetProps {
  open: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: 'شغّل الكاميرا',
    text: 'كل حاجة بتحصل جوه المتصفح: مفيش فريم بيتبعت لأي سيرفر. لو المتصفح سأل عن إذن الكاميرا، اختار «السماح».',
  },
  {
    title: 'التقط الخلفية',
    text: 'اضغط «التقاط الخلفية» (أو حرف B) واخرج من الكادر ٣ ثواني. البرنامج بياخد متوسط ٣٠ فريم للمكان الفاضي.',
  },
  {
    title: 'اختار لون القماشة',
    text: 'ارفع قماشة بأي لون، واضغط عليها في الصورة (أو C ياخد اللون اللي في نص الشاشة). القماشة هي اللي بتختفي.',
  },
  {
    title: 'جرّب الأوضاع',
    text: '1 = خفاء بس · 2 = كلونات · 3 = كلونات بتتلاشى · 4 = خفاء وكلونات. الكلونات بتتحط كل ٢.٥ ثانية وبحد أقصى ٥.',
  },
];

const KEYS = [
  ['B', 'التقاط الخلفية'],
  ['C', 'اختيار اللون من النص'],
  ['1 – 4', 'تغيير الوضع'],
  ['X', 'مسح الكلونات'],
  ['Esc', 'إغلاق النوافذ'],
  ['?', 'التعليمات'],
];

export function HelpSheet({ open, onClose }: HelpSheetProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="طريقة الاستخدام" onClick={onClose}>
      <div className="sheet__panel" onClick={(event) => event.stopPropagation()}>
        <div className="sheet__head">
          <h2 className="sheet__title">طريقة الاستخدام</h2>
          <button ref={closeRef} type="button" className="iconbtn" onClick={onClose} aria-label="إغلاق">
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

        <h3 className="sheet__subtitle">اختصارات الكيبورد</h3>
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
