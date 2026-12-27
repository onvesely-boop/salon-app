import { useState, type FormEvent } from 'react';
import { NOTE_MAX_LENGTH } from '../domain/rules';
import { cs, formatDay } from '../i18n/cs';

type Props = { date: string; note: string; onSave: (text: string) => void; onClose: () => void };

export function NotePanel({ date, note, onSave, onClose }: Props) {
  const [text, setText] = useState(note);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(text);
  };
  return (
    <form className="note-form" onSubmit={submit}>
      <div className="form-top">
        <h2>{cs.note.title}</h2>
        <button className="button-link" type="button" onClick={onClose}>{cs.form.close}</button>
      </div>
      <div className="field">
        <label htmlFor="note">{formatDay(date)}</label>
        <input
          id="note"
          value={text}
          maxLength={NOTE_MAX_LENGTH}
          placeholder={cs.note.placeholder}
          autoComplete="off"
          enterKeyHint="done"
          autoFocus={!note}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <button className="button-main" type="submit">{cs.note.save}</button>
      {note && <button className="button-link" type="button" onClick={() => onSave('')}>{cs.note.remove}</button>}
    </form>
  );
}
