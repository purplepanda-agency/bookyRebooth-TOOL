import { useEffect, useState } from "react";
import {
  isSellerAvailableOnDay,
  type AvailabilitySeller,
} from "../api/client";
import { mediaUrl } from "../config";

type SellerPickerModalProps = {
  open: boolean;
  sellers: AvailabilitySeller[];
  selectedSellerId: string | null;
  lockedSellerId?: string | null;
  findingNextSellerId?: string | null;
  onClose: () => void;
  onSelect: (sellerId: string | null) => void;
  onFindNextAvailable: (sellerId: string) => void | Promise<void>;
};

export function SellerPickerModal({
  open,
  sellers,
  selectedSellerId,
  lockedSellerId = null,
  findingNextSellerId = null,
  onClose,
  onSelect,
  onFindNextAvailable,
}: SellerPickerModalProps) {
  const [localError, setLocalError] = useState<string | null>(null);
  const locked = Boolean(lockedSellerId);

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

  useEffect(() => {
    if (!open) setLocalError(null);
  }, [open]);

  if (!open) return null;

  const visibleSellers = (
    locked
      ? sellers.filter((seller) => seller.sellerId === lockedSellerId)
      : sellers
  )
    .slice()
    .sort((a, b) => {
      const aAvailable = isSellerAvailableOnDay(a) ? 0 : 1;
      const bAvailable = isSellerAvailableOnDay(b) ? 0 : 1;
      return aAvailable - bAvailable;
    });

  return (
    <div className="seller-modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="seller-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="seller-modal-header">
          <h2 id="seller-modal-title">Kies een verkoper</h2>
          <button
            type="button"
            className="seller-modal-close"
            onClick={onClose}
            aria-label="Sluiten"
          >
            ×
          </button>
        </div>

        <div className="seller-modal-list">
          {!locked ? (
            <button
              type="button"
              className={`seller-option${selectedSellerId === null ? " is-selected" : ""}`}
              onClick={() => {
                onSelect(null);
                onClose();
              }}
            >
              <span
                className="seller-option-avatar seller-option-avatar-empty"
                aria-hidden
              >
                −
              </span>
              <span className="seller-option-name">Geen voorkeur</span>
            </button>
          ) : null}

          {visibleSellers.map((seller) => {
            const image = mediaUrl(seller.imageUrl);
            const available = isSellerAvailableOnDay(seller);
            const selected = selectedSellerId === seller.sellerId;
            const finding = findingNextSellerId === seller.sellerId;

            if (!available) {
              return (
                <div
                  key={seller.sellerId}
                  className={`seller-option is-unavailable${selected ? " is-selected" : ""}`}
                >
                  {image ? (
                    <img className="seller-option-avatar" src={image} alt="" />
                  ) : (
                    <span
                      className="seller-option-avatar seller-option-avatar-fallback"
                      aria-hidden
                    >
                      {seller.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="seller-option-body">
                    <span className="seller-option-name">{seller.name}</span>
                    <span className="seller-option-unavailable-note">
                      Niet beschikbaar op geselecteerde dag
                    </span>
                  </div>
                  <button
                    type="button"
                    className="seller-option-next-btn"
                    disabled={Boolean(findingNextSellerId)}
                    onClick={() => {
                      setLocalError(null);
                      void Promise.resolve(onFindNextAvailable(seller.sellerId)).catch(
                        (err: unknown) => {
                          setLocalError(
                            err instanceof Error
                              ? err.message
                              : "Geen beschikbaar moment gevonden",
                          );
                        },
                      );
                    }}
                  >
                    {finding
                      ? "Zoeken…"
                      : "Naar eerstvolgende beschikbare moment"}
                  </button>
                </div>
              );
            }

            return (
              <button
                key={seller.sellerId}
                type="button"
                className={`seller-option${selected ? " is-selected" : ""}`}
                onClick={() => {
                  onSelect(seller.sellerId);
                  onClose();
                }}
              >
                {image ? (
                  <img className="seller-option-avatar" src={image} alt="" />
                ) : (
                  <span
                    className="seller-option-avatar seller-option-avatar-fallback"
                    aria-hidden
                  >
                    {seller.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="seller-option-name">{seller.name}</span>
              </button>
            );
          })}
        </div>

        {localError ? (
          <p className="seller-modal-error">{localError}</p>
        ) : null}
      </div>
    </div>
  );
}
