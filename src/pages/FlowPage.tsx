import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  fetchFlow,
  trackNotFound404,
  type PublicFlow,
  type PublicFlowStep,
} from "../api/client";
import { useBootstrap } from "../bootstrap/BootstrapContext";
import { ChoiceGrid } from "../components/ChoiceGrid";
import { ConfirmationStep } from "../components/ConfirmationStep";
import { FlowBreadcrumbs } from "../components/FlowBreadcrumbs";
import { SellersAgendaStep } from "../components/SellersAgendaStep";
import { StepContentBlocks } from "../components/StepContentBlocks";
import { buildBookingSegment } from "../flow/bookingSegment";
import {
  buildFlowBreadcrumbs,
  flowPath,
  resolveFlowProgress,
  buildBookingStepResults,
  selectionByType,
  type FlowBreadcrumb,
} from "../flow/progress";

export function FlowPage() {
  const params = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { entityName } = useBootstrap();
  const flowSlug = String(params.flowSlug || "")
    .trim()
    .toLowerCase();
  const lockedSellerId = searchParams.get("sellerId")?.trim() || null;
  const choiceSegments = useMemo(
    () =>
      String(params["*"] || "")
        .split("/")
        .map((part) => part.trim())
        .filter(Boolean),
    [params],
  );

  const [flow, setFlow] = useState<PublicFlow | null>(null);
  const [steps, setSteps] = useState<PublicFlowStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const trackedInvalidPath = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!flowSlug) {
        setError("Flow niet gevonden");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = await fetchFlow(flowSlug);
        if (cancelled) return;
        setFlow(data.flow);
        setSteps(data.steps);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Laden mislukt");
          setFlow(null);
          setSteps([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [flowSlug]);

  const progress = useMemo(
    () => resolveFlowProgress(steps, choiceSegments),
    [steps, choiceSegments],
  );

  useEffect(() => {
    if (!flow || progress.status !== "invalid") return;
    const path = choiceSegments.length
      ? `/flow/${flow.slug}/${choiceSegments.join("/")}`
      : `/flow/${flow.slug}`;
    if (trackedInvalidPath.current === path) return;
    trackedInvalidPath.current = path;
    trackNotFound404(`${progress.message} (${path})`);
  }, [flow, progress, choiceSegments]);

  const breadcrumbs = useMemo<FlowBreadcrumb[]>(() => {
    if (!flow || progress.status === "invalid") return [];
    const onConfirmation =
      progress.status === "step" &&
      progress.currentStep.type === "CONFIRMATION";
    const onAgenda =
      progress.status === "step" &&
      progress.currentStep.type === "SELLERS_AGENDA";
    return buildFlowBreadcrumbs(
      flow.name,
      flow.slug,
      progress.selections,
      choiceSegments,
      {
        confirmationLabel: onConfirmation
          ? progress.currentStep.title?.trim() || "Formulier"
          : null,
        onAgenda,
        sellerId: lockedSellerId,
      },
    );
  }, [flow, progress, choiceSegments, lockedSellerId]);

  if (loading) {
    return (
      <main className="home-main">
        <div className="state-box muted">Flow laden…</div>
      </main>
    );
  }

  if (error || !flow) {
    return (
      <main className="home-main">
        <div className="state-box error">
          <strong>Flow niet beschikbaar</strong>
          <p style={{ marginTop: "0.75rem" }}>{error || "Onbekende fout"}</p>
          <p style={{ marginTop: "1rem" }}>
            <Link to="/">Terug naar overzicht</Link>
          </p>
        </div>
      </main>
    );
  }

  if (progress.status === "invalid") {
    return (
      <main className="home-main">
        <div className="not-found-box">
          <h1 className="not-found-title">
            Het lijkt erop dat je een verkeerde afslag nam.
          </h1>
          <p className="not-found-text">
            Geen probleem. Ga via de knop hieronder weer naar de startpagina om
            een afspraak te boeken.
          </p>
          <Link className="not-found-btn" to="/">
            Maak een nieuwe afspraak
          </Link>
        </div>
      </main>
    );
  }

  if (progress.status === "complete") {
    return (
      <main className="home-main home-main-step">
        <FlowBreadcrumbs items={breadcrumbs} />
        <div className="state-box muted">
          <strong>Einde van deze flow</strong>
          <p style={{ marginTop: "0.75rem" }}>
            Alle stappen zijn doorlopen.
          </p>
          <p style={{ marginTop: "1rem" }}>
            <Link to="/">Terug naar overzicht</Link>
          </p>
        </div>
      </main>
    );
  }

  const { currentStep, selections } = progress;
  const locationSelection = selectionByType(selections, "LOCATIONS");
  const categorySelection = selectionByType(selections, "CATEGORIES");
  const productSelection = selectionByType(selections, "PRODUCT_SET");
  const bookingSelection = [...selections]
    .reverse()
    .find((selection) => selection.type === "SELLERS_AGENDA" && selection.booking);

  if (currentStep.type === "SELLERS_AGENDA") {
    return (
      <main className="home-main home-main-agenda">
        <div className="step-heading">
          <FlowBreadcrumbs items={breadcrumbs} />
        </div>
        <SellersAgendaStep
          locationSlug={locationSelection?.option?.slug ?? null}
          categorySlug={categorySelection?.option?.slug ?? null}
          lockedSellerId={lockedSellerId}
          onConfirm={(input) => {
            const segment = buildBookingSegment(input);
            navigate(
              flowPath(flow.slug, [...choiceSegments, segment], {
                sellerId: lockedSellerId,
              }),
            );
          }}
        />
        <StepContentBlocks blocks={currentStep.contentBlocks} />
      </main>
    );
  }

  if (currentStep.type === "CONFIRMATION") {
    if (!bookingSelection?.booking) {
      return (
        <main className="home-main">
          <div className="state-box error">
            <strong>Afspraak ontbreekt</strong>
            <p style={{ marginTop: "0.75rem" }}>
              Kies eerst een datum en tijdslot.
            </p>
            <p style={{ marginTop: "1rem" }}>
              <Link
                to={flowPath(flow.slug, choiceSegments.slice(0, -1) || [], {
                  sellerId: lockedSellerId,
                })}
              >
                Terug naar agenda
              </Link>
            </p>
          </div>
        </main>
      );
    }

    return (
      <main className="home-main home-main-confirm">
        <div className="step-heading">
          <FlowBreadcrumbs items={breadcrumbs} />
        </div>
        <ConfirmationStep
          formTitle={currentStep.title?.trim() || "Persoonlijke gegevens"}
          entityName={entityName}
          flowSlug={flowSlug}
          booking={bookingSelection.booking}
          location={locationSelection?.option ?? null}
          category={categorySelection?.option ?? null}
          product={productSelection?.option ?? null}
          productLink={
            currentStep.productLinkEnabled
              ? {
                  enabled: true,
                  title:
                    currentStep.productLinkTitle?.trim() || "Kies een product",
                  noProductDescription:
                    currentStep.noProductDescription?.trim() ||
                    "Nog geen product gekozen",
                  products: currentStep.options,
                }
              : null
          }
          locationSlug={locationSelection?.option?.slug ?? null}
          categorySlug={categorySelection?.option?.slug ?? null}
          stepResults={buildBookingStepResults(selections)}
        />
        <StepContentBlocks blocks={currentStep.contentBlocks} />
      </main>
    );
  }

  const variant = currentStep.type === "PRODUCT_SET" ? "products" : "default";
  const stepTitle =
    currentStep.type === "CATEGORIES" ||
    currentStep.type === "LOCATIONS" ||
    currentStep.type === "PRODUCT_SET"
      ? currentStep.title?.trim() || null
      : null;

  return (
    <main className="home-main home-main-step">
      <div className="step-heading">
        <FlowBreadcrumbs items={breadcrumbs} />
        {stepTitle ? <p className="home-intro">{stepTitle}</p> : null}
      </div>
      <ChoiceGrid
        options={currentStep.options}
        variant={variant}
        showAddress={currentStep.type === "LOCATIONS"}
        imageFit={currentStep.imageFit ?? "contain"}
        toOption={(option) =>
          flowPath(flow.slug, [...choiceSegments, option.slug], {
            sellerId: lockedSellerId,
          })
        }
      />
      <StepContentBlocks blocks={currentStep.contentBlocks} />
    </main>
  );
}
