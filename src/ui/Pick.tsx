import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

type PickProps = { label: string; options: string[]; value: number; onChange: (value: number) => void };

const GAP = 8;

/** A dropdown that belongs to the ticket. It works with the keyboard and screen readers the way a normal select does. */
export function Pick({ label, options, value, onChange }: PickProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(value);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();

  const show = () => {
    setActive(value);
    setOpen(true);
  };
  const choose = (i: number) => {
    onChange(i);
    setOpen(false);
  };

  // The list lives outside the ticket, because the ticket's punched edges would cut it off.
  useLayoutEffect(() => {
    if (!open) return;
    const from = button.current!.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h, style } = list.current!;
    const below = from.bottom + GAP;
    const above = from.top - GAP - h;
    const top = below + h > innerHeight - GAP && above > GAP ? above : below;
    style.left = `${Math.max(GAP, Math.min(from.left, innerWidth - w - GAP))}px`;
    // With no room on either side, such as a phone on its side, the list covers the button instead of leaving the screen.
    style.top = `${Math.max(GAP, Math.min(top, innerHeight - h - GAP))}px`;
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const off = new AbortController();
    const close = () => setOpen(false);
    const outside = (event: PointerEvent) => {
      const at = event.target as Node;
      if (!button.current?.contains(at) && !list.current?.contains(at)) close();
    };
    addEventListener("pointerdown", outside, { signal: off.signal });
    addEventListener("scroll", close, { signal: off.signal, passive: true });
    addEventListener("resize", close, { signal: off.signal });
    return () => off.abort();
  }, [open]);

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const last = options.length - 1;
    const moves: Record<string, number> = { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last };

    if (!open) {
      if (key in moves || key === "Enter" || key === " ") {
        event.preventDefault();
        show();
      }
      return;
    }
    if (key === "Tab") return choose(active);
    if (key === "Escape") setOpen(false);
    else if (key in moves) setActive(moves[key]!);
    else if (key === "Enter" || (key === " " && event.timeStamp - typed.current.at > 600)) choose(active);
    else if (key.length === 1) {
      // Typing jumps to the first option that starts with those letters.
      const text = (event.timeStamp - typed.current.at > 600 ? "" : typed.current.text) + key.toLowerCase();
      typed.current = { text, at: event.timeStamp };
      const match = options.findIndex((option) => option.toLowerCase().startsWith(text));
      if (match >= 0) setActive(match);
    } else return;
    event.preventDefault();
  };

  return (
    <span className="pick" data-open={open}>
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}${active}` : undefined}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        onClick={() => {
          button.current?.focus({ preventScroll: true }); // Safari doesn't focus a button when it's clicked
          if (open) setOpen(false);
          else show();
        }}
      >
        {options[value]}
      </button>
      {open &&
        createPortal(
          <ul ref={list} id={id} className="pick-list" role="listbox" aria-label={label} onPointerDown={(event) => event.preventDefault()}>
            {options.map((option, i) => (
              <li
                key={option}
                id={`${id}${i}`}
                role="option"
                aria-selected={i === value}
                data-active={i === active}
                onPointerMove={() => setActive(i)}
                onClick={() => choose(i)}
              >
                {option}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </span>
  );
}
