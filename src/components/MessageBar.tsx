import { cs } from '../i18n/cs';

type Props = { text: string; onUndo?: (() => void) | undefined; onClose: () => void };

export function MessageBar({ text, onUndo, onClose }: Props) {
  return (
    <div className="message" role="status">
      <span className="message-text">{text}</span>
      {onUndo && <button className="message-undo" onClick={onUndo}>{cs.undo}</button>}
      <button className="message-ok" onClick={onClose}>{cs.ok}</button>
    </div>
  );
}
