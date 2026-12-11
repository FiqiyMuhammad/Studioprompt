"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef } from "react";

interface AutoGrowTextareaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "rows"> {
  minRows?: number;
  maxRows?: number;
}

export function AutoGrowTextarea({
  minRows = 1,
  maxRows = 4,
  value,
  className = "",
  onChange,
  ...props
}: AutoGrowTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;

    const computed = window.getComputedStyle(el);
    const lineHeight = parseFloat(computed.lineHeight) || 24;
    const paddingTop = parseFloat(computed.paddingTop) || 11;
    const paddingBottom = parseFloat(computed.paddingBottom) || 11;
    const borderTop = parseFloat(computed.borderTopWidth) || 1;
    const borderBottom = parseFloat(computed.borderBottomWidth) || 1;
    const borderVertical = borderTop + borderBottom;
    const chrome = paddingTop + paddingBottom + borderVertical;

    const minHeight = Math.ceil(lineHeight * minRows + chrome);
    const maxHeight = Math.ceil(lineHeight * maxRows + chrome);

    el.style.height = "auto";
    const naturalHeight = el.scrollHeight + borderVertical;
    const nextHeight = Math.max(minHeight, Math.min(naturalHeight, maxHeight));

    el.style.height = `${nextHeight}px`;
    el.style.overflowY = naturalHeight > maxHeight + 1 ? "auto" : "hidden";
  }, [minRows, maxRows]);

  useLayoutEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      adjustHeight();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [adjustHeight]);

  return (
    <textarea
      ref={textareaRef}
      rows={minRows}
      value={value}
      onChange={(e) => {
        onChange?.(e);
        adjustHeight();
      }}
      className={`clean-scrollbar resize-none ${className}`}
      {...props}
    />
  );
}
