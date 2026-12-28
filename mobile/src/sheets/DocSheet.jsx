import { Sheet } from '../ui/controls'

// מסמך של כותרות ופסקאות (פרטיות, תנאים, נגישות), אותו נוסח כמו באתר
export default function DocSheet({ doc, onClose }) {
  return (
    <Sheet title={doc.title} onClose={onClose}>
      <div className="grid gap-4 text-[14px] leading-relaxed">
        <p className="text-[12px] text-ink-mute">{doc.updated}</p>
        {doc.sections.map(([heading, paragraphs]) => (
          <section key={heading} className="grid gap-1.5">
            <h3 className="text-[16px] font-bold">{heading}</h3>
            {paragraphs.map((p) => <p key={p} className="text-ink-soft">{p}</p>)}
          </section>
        ))}
      </div>
    </Sheet>
  )
}
