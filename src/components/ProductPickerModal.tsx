import { useEffect } from "react";
import type { PublicStepOption } from "../api/client";
import { mediaUrl } from "../config";

type ProductPickerModalProps = {
  open: boolean;
  title: string;
  products: PublicStepOption[];
  selectedProductId: string | null;
  onClose: () => void;
  onSelect: (product: PublicStepOption | null) => void;
};

export function ProductPickerModal({
  open,
  title,
  products,
  selectedProductId,
  onClose,
  onSelect,
}: ProductPickerModalProps) {
  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="seller-modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="seller-modal product-picker-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-picker-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="seller-modal-header">
          <h2 id="product-picker-title">{title}</h2>
          <button
            type="button"
            className="seller-modal-close"
            onClick={onClose}
            aria-label="Sluiten"
          >
            ×
          </button>
        </div>

        {products.length === 0 ? (
          <p className="muted">Geen producten beschikbaar.</p>
        ) : (
          <div className="product-picker-grid">
            {products.map((product) => {
              const image = mediaUrl(product.imageUrl);
              const selected = selectedProductId === product.id;
              return (
                <button
                  key={product.id}
                  type="button"
                  className={`product-picker-option${selected ? " is-selected" : ""}`}
                  onClick={() => {
                    onSelect(product);
                    onClose();
                  }}
                >
                  {image ? (
                    <img
                      className="product-picker-option-image"
                      src={image}
                      alt=""
                    />
                  ) : (
                    <div className="product-picker-option-image placeholder">
                      Geen foto
                    </div>
                  )}
                  <span className="product-picker-option-name">
                    {product.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {selectedProductId ? (
          <button
            type="button"
            className="product-picker-clear"
            onClick={() => {
              onSelect(null);
              onClose();
            }}
          >
            Selectie wissen
          </button>
        ) : null}
      </div>
    </div>
  );
}
