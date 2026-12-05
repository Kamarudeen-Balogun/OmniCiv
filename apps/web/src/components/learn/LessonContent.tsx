import type { ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import type { LessonBlock } from "@/lib/data/learn";
import type { PlotSpec } from "@/lib/compute/types";
import { Math } from "@/components/compute/Math";
import { ParametersTable } from "@/components/compute/ParametersTable";
import { MohrCircle } from "@/components/compute/MohrCircle";
import { BeamDiagram } from "@/components/compute/BeamDiagram";
import { ChannelSection } from "@/components/compute/ChannelSection";
import { RcSection } from "@/components/compute/RcSection";
import { ShearTruss } from "@/components/compute/ShearTruss";
import { ColumnCurve } from "@/components/compute/ColumnCurve";
import { RcInteraction } from "@/components/compute/RcInteraction";
import { BearingCapacityChart } from "@/components/compute/BearingCapacityChart";
import { EarthPressureDiagram, GravityWallSchematic } from "@/components/compute/EarthPressureChart";
import { SlopeFsCurve, SlopeSlicesSchematic } from "@/components/compute/SlopeStabilityChart";
import { HorizontalCurveChart } from "@/components/compute/HorizontalCurveChart";
import {
  ConsolidationCompressionCurve,
  ConsolidationRateCurve,
  ConsolidationLayerSchematic,
} from "@/components/compute/ConsolidationChart";
import { PipeFlowMoodyChart, PipeFlowSystemChart } from "@/components/compute/PipeFlowChart";
import { SedimentationChart } from "@/components/compute/SedimentationChart";
import { LevelProfileChart } from "@/components/compute/LevelProfileChart";
import { TrussDiagram } from "@/components/compute/TrussDiagram";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { LessonFigure } from "@/components/learn/LessonFigure";
import { CheckpointBlock } from "@/components/learn/CheckpointBlock";
import { resolveCheckpoint, type CheckpointState } from "@/lib/learn/checkpoints";
import { Icon, type IconName } from "@/components/ui/Icon";
import { splitTableMentions } from "@/lib/orchestrator/table-links";

/**
 * LessonContent — renders a lesson's structured blocks. Concepts are taught the
 * OmniCiv way: nomenclature first, then math, then a real diagram or a full
 * worked calculation. Every visual is the *same* component the app uses
 * for production results, so what the learner sees is exactly what the engine
 * produces — the UI never re-derives a number. Pure/SSR (KaTeX renders on the
 * server), so lessons ship almost no client JS.
 */

/** Minimal inline emphasis: **bold** segments become <strong>. Table
 * mentions with a standard in them ("BS 8110-1 Table 3.25") also become
 * links to the structured table page — qualified mentions only, because a
 * lesson block carries no code context for bare "Table N" mentions.
 * Anything with no page stays plain text, never a wrong link. */
function richText(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let key = 0;
  for (const [i, seg] of text.split("**").entries()) {
    if (!seg) continue;
    const bold = i % 2 === 1;
    for (const m of splitTableMentions(seg)) {
      if (m.table) {
        out.push(
          <Link
            key={key++}
            href={`/knowledge/tables/${m.table}` as Route}
            className="font-medium text-accent underline decoration-accent/50 underline-offset-2 hover:decoration-accent"
          >
            {bold ? <strong>{m.text}</strong> : m.text}
          </Link>,
        );
      } else if (bold) {
        out.push(
          <strong key={key++} className="font-semibold text-text">
            {m.text}
          </strong>,
        );
      } else {
        out.push(<span key={key++}>{m.text}</span>);
      }
    }
  }
  return out;
}

const CALLOUT: Record<
  "note" | "define" | "warn",
  { cls: string; icon: IconName; label: string }
> = {
  note: { cls: "border-primary/30 bg-primary-soft/50 text-primary", icon: "sparkle", label: "Note" },
  define: { cls: "border-accent/30 bg-accent-soft/50 text-accent", icon: "book", label: "Definition" },
  warn: { cls: "border-warning/40 bg-warning-soft/60 text-warning", icon: "shield", label: "Watch out" },
};

function PlotFigure({ plot }: { plot: PlotSpec }) {
  if (plot.kind === "mohr_circles") {
    return (
      <div className="rounded-md border border-border bg-surface p-2">
        <MohrCircle circles={plot.circles} phi={plot.phi} cohesion={plot.cohesion} unit={plot.unit} />
      </div>
    );
  }
  if (plot.kind === "beam_diagram") {
    return (
      // viewBox-based diagram: on a phone let it scale to the full column width
      // (min-w-0) so it's big and fully visible with no sideways swipe; restore
      // the intrinsic min-width from sm up, scrolling inside this box there.
      // The 3D view comes along behind the shared switch (LessonFigure).
      <LessonFigure plot={plot} group="beam">
        <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
          <div className="min-w-0 sm:min-w-[520px]">
            <BeamDiagram
            length={plot.length}
            lengthUnit={plot.lengthUnit}
            forceUnit={plot.forceUnit}
            momentUnit={plot.momentUnit}
            supports={plot.supports}
            pointLoads={plot.pointLoads}
            distributedLoads={plot.distributedLoads}
            udl={plot.udl}
            appliedMoments={plot.appliedMoments}
            reactions={plot.reactions}
            shear={plot.shear}
            moment={plot.moment}
            maxMoment={plot.maxMoment}
            maxHogging={plot.maxHogging}
            contraflexure={plot.contraflexure}
            deflection={plot.deflection}
            maxDeflection={plot.maxDeflection}
            deflectionUnit={plot.deflectionUnit}
          />
          </div>
        </div>
      </LessonFigure>
    );
  }
  if (plot.kind === "channel_section") {
    return (
      // Same responsive treatment as the beam diagram: full column width on a
      // phone, intrinsic width from sm up (scrolls inside the box there).
      <LessonFigure plot={plot} group="channel">
        <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
          <div className="min-w-0 sm:min-w-[360px]">
            <ChannelSection
            shape={plot.shape}
            b={plot.b}
            y={plot.y}
            sideSlope={plot.sideSlope}
            diameter={plot.diameter}
            topWidth={plot.topWidth}
            area={plot.area}
            wettedPerimeter={plot.wettedPerimeter}
            hydraulicRadius={plot.hydraulicRadius}
            froude={plot.froude}
            regime={plot.regime}
            lengthUnit={plot.lengthUnit}
          />
        </div>
      </div>
      </LessonFigure>
    );
  }
  if (plot.kind === "rc_section") {
    return (
      // Same responsive treatment: full column width on a phone, intrinsic
      // width from sm up (the two-panel section + stress block is ~360px wide).
      <LessonFigure plot={plot} group="rc-section">
        <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
          <div className="min-w-0 sm:min-w-[360px]">
            <RcSection
            shape={plot.shape}
            code={plot.code}
            b={plot.b}
            d={plot.d}
            bf={plot.bf}
            hf={plot.hf}
            bw={plot.bw}
            x={plot.x}
            lambdaX={plot.lambdaX}
            z={plot.z}
            dPrime={plot.dPrime}
            AsPrime={plot.AsPrime}
            etaFcd={plot.etaFcd}
            Fc={plot.Fc}
            Fs={plot.Fs}
            Fsc={plot.Fsc}
            phi={plot.phi}
            lengthUnit={plot.lengthUnit}
            stressUnit={plot.stressUnit}
            forceUnit={plot.forceUnit}
          />
        </div>
      </div>
      </LessonFigure>
    );
  }
  if (plot.kind === "shear_truss") {
    return (
      // Same responsive treatment: full column width on a phone, intrinsic width
      // from sm up (the strut-and-tie truss is ~360px wide).
      <LessonFigure plot={plot} group="shear-truss">
        <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
          <div className="min-w-0 sm:min-w-[360px]">
            <ShearTruss
            code={plot.code}
            shape={plot.shape}
            bw={plot.bw}
            d={plot.d}
            z={plot.z}
            thetaDeg={plot.thetaDeg}
            VRd={plot.VRd}
            VEd={plot.VEd}
            aswS={plot.aswS}
            mode={plot.mode}
            lengthUnit={plot.lengthUnit}
            forceUnit={plot.forceUnit}
          />
        </div>
      </div>
      </LessonFigure>
    );
  }
  if (plot.kind === "column_curve") {
    return (
      // Same responsive treatment: full column width on a phone, intrinsic width
      // from sm up (the χ–λ̄ / σ_cr–λ curve is ~380px wide).
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[380px]">
          <ColumnCurve
            title={plot.title}
            curve={plot.curve}
            normalized={plot.normalized}
            xLabel={plot.xLabel}
            yLabel={plot.yLabel}
            eulerCurve={plot.eulerCurve}
            codeCurve={plot.codeCurve}
            yieldCut={plot.yieldCut}
            marker={plot.marker}
          />
        </div>
      </div>
    );
  }
  if (plot.kind === "rc_interaction") {
    return (
      // Same responsive treatment: full column width on a phone, intrinsic width
      // from sm up (the N–M interaction diagram is ~400px wide).
      <LessonFigure plot={plot} group="rc-interaction">
        <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
          <div className="min-w-0 sm:min-w-[400px]">
            <RcInteraction
            code={plot.code}
            shape={plot.shape}
            mode={plot.mode}
            curve={plot.curve}
            anchors={plot.anchors}
            marker={plot.marker}
            momentUnit={plot.momentUnit}
            axialUnit={plot.axialUnit}
          />
        </div>
      </div>
      </LessonFigure>
    );
  }
  if (plot.kind === "bearing_capacity") {
    return (
      // Same responsive treatment: full column width on a phone, intrinsic width
      // from sm up (the q_ult–B curve + three-term split is ~460px wide).
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[460px]">
          <BearingCapacityChart
            method={plot.method}
            shape={plot.shape}
            mode={plot.mode}
            curve={plot.curve}
            marker={plot.marker}
            terms={plot.terms}
            qUnit={plot.qUnit}
            bUnit={plot.bUnit}
          />
        </div>
      </div>
    );
  }
  if (plot.kind === "earth_pressure") {
    // Pressure-vs-depth distribution always; the gravity-wall schematic too when
    // the run solved for wall stability. Each keeps the responsive frame (full
    // width on a phone, intrinsic ~480px width from sm up).
    return (
      <div className="space-y-3">
        <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
          <div className="min-w-0 sm:min-w-[480px]">
            <EarthPressureDiagram
              method={plot.method}
              condition={plot.condition}
              H={plot.H}
              profile={plot.profile}
              resultant={plot.resultant}
              zCrack={plot.zCrack}
              components={plot.components}
              pressureUnit={plot.pressureUnit}
              depthUnit={plot.depthUnit}
              thrustUnit={plot.thrustUnit}
            />
          </div>
        </div>
        {plot.wall ? (
          <LessonFigure plot={plot} group="wall">
            <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
              <div className="min-w-0 sm:min-w-[480px]">
                <GravityWallSchematic
                  wall={plot.wall}
                  resultant={plot.resultant}
                  pressureUnit={plot.pressureUnit}
                  depthUnit={plot.depthUnit}
                  thrustUnit={plot.thrustUnit}
                />
              </div>
            </div>
          </LessonFigure>
        ) : null}
      </div>
    );
  }
  if (plot.kind === "slope_stability") {
    // Method of slices → the circle-and-slices schematic (equal-aspect, ~460px);
    // infinite / planar → the FS-vs-angle curve. Same responsive frame.
    // The slices schematic gets the 3D switch (LessonFigure finds no 3D
    // sibling for the FS curve, so that mode renders unchanged, 2D-only).
    return (
      <LessonFigure plot={plot} group="slope-slices">
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[460px]">
          {plot.method === "slices" ? (
            <SlopeSlicesSchematic
              ground={plot.ground}
              circle={plot.circle}
              slices={plot.slices}
              geom={plot.geom}
              fsFellenius={plot.fsFellenius}
              fsBishop={plot.fsBishop}
              lengthUnit={plot.lengthUnit}
            />
          ) : (
            <SlopeFsCurve
              method={plot.method}
              slopeAngleDeg={plot.slopeAngleDeg}
              fsVsAngle={plot.fsVsAngle}
              fsVsTheta={plot.fsVsTheta}
              thetaCritDeg={plot.thetaCritDeg}
              operating={plot.operating}
            />
          )}
        </div>
      </div>
      </LessonFigure>
    );
  }
  if (plot.kind === "horizontal_curve") {
    // Super-elevation-vs-radius design chart (~460px). Same responsive frame:
    // full column width on a phone, intrinsic width from sm up.
    return (
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[460px]">
          <HorizontalCurveChart
            mode={plot.mode}
            speed={plot.speed}
            speedUnit={plot.speedUnit}
            lengthUnit={plot.lengthUnit}
            eMax={plot.eMax}
            fMax={plot.fMax}
            rMin={plot.rMin}
            rNc={plot.rNc}
            curve={plot.curve}
            operating={plot.operating}
          />
        </div>
      </div>
    );
  }
  if (plot.kind === "consolidation") {
    // One-dimensional consolidation. settlement → e–log σ' compression curve;
    // layer (mv) → before/after settlement schematic; time / degree / cv →
    // Terzaghi U–T_v rate curve. Same responsive frame as the other geotech plots.
    // Only the layer schematic gets the 3D switch (the other modes are pure
    // charts — LessonFigure renders them unchanged, 2D-only).
    return (
      <LessonFigure plot={plot} group="consolidation-layer">
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[460px]">
          {plot.mode === "settlement" ? (
            <ConsolidationCompressionCurve
              compression={plot.compression}
              markers={plot.markers}
              Sc={plot.Sc}
              Cc={plot.Cc}
              Cr={plot.Cr}
              caseLabel={plot.case}
              stressUnit={plot.stressUnit}
              lengthUnit={plot.lengthUnit}
            />
          ) : plot.mode === "layer" ? (
            <ConsolidationLayerSchematic
              H0={plot.H0}
              Sc={plot.Sc}
              strain={plot.strain}
              sigma0={plot.sigma0}
              sigmaF={plot.sigmaF}
              deltaSigma={plot.deltaSigma}
              stressUnit={plot.stressUnit}
              lengthUnit={plot.lengthUnit}
            />
          ) : (
            <ConsolidationRateCurve
              mode={plot.mode}
              rate={plot.rate}
              operating={plot.operating}
              Hdr={plot.Hdr}
              cv={plot.cv}
              fitU={plot.fitU}
              lengthUnit={plot.lengthUnit}
            />
          )}
        </div>
      </div>
      </LessonFigure>
    );
  }
  if (plot.kind === "pipe_flow") {
    // Pressurised full-bore pipe. moody (Darcy–Weisbach) → the f–Re Moody chart;
    // system (Hazen–Williams) → the head-loss-vs-discharge curve. Same responsive
    // frame as the other hydraulics plots.
    return (
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[460px]">
          {plot.mode === "moody" ? (
            <PipeFlowMoodyChart
              laminar={plot.laminar}
              turbulent={plot.turbulent}
              operating={plot.operating}
              relRough={plot.relRough}
              regime={plot.regime}
            />
          ) : (
            <PipeFlowSystemChart
              curve={plot.curve}
              operating={plot.operating}
              regime={plot.regime}
              lengthUnit={plot.lengthUnit}
            />
          )}
        </div>
      </div>
    );
  }
  if (plot.kind === "sedimentation") {
    // Discrete (Type I) settling — settling velocity vs particle diameter on log–log
    // axes, with the operating particle and (in a basin solve) the overflow-rate
    // cut-off and critical diameter. Same responsive frame as the other charts.
    return (
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[460px]">
          <SedimentationChart
            curve={plot.curve}
            operating={plot.operating}
            reStokesD={plot.reStokesD}
            reNewtonD={plot.reNewtonD}
            vo={plot.vo}
            voMmS={plot.voMmS}
            dCrit={plot.dCrit}
            mode={plot.mode}
            lengthUnit={plot.lengthUnit}
            velocityUnit={plot.velocityUnit}
          />
        </div>
      </div>
    );
  }
  if (plot.kind === "level_profile") {
    // Differential levelling — reduced level against chainage (or station order),
    // datum / change point / intermediate / closing markers, and the adjusted
    // profile dashed onto the benchmark on a closed run. Same responsive frame.
    return (
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[460px]">
          <LevelProfileChart
            points={plot.points}
            unit={plot.unit}
            xLabel={plot.xLabel}
            xUnit={plot.xUnit}
            datumRl={plot.datumRl}
            closingRl={plot.closingRl}
            adjusted={plot.adjusted}
          />
        </div>
      </div>
    );
  }
  if (plot.kind === "truss_diagram") {
    // Planar pin-jointed truss — geometry to scale, members colour-coded by force
    // (tension / compression / zero-force) and weighted by |force|, with supports,
    // applied loads, reactions and the method-of-sections cut. Same responsive frame.
    return (
      <LessonFigure plot={plot} group="truss">
      <div className="overflow-x-auto rounded-md border border-border bg-surface p-3">
        <div className="min-w-0 sm:min-w-[460px]">
          <TrussDiagram
            joints={plot.joints}
            members={plot.members}
            loads={plot.loads}
            reactions={plot.reactions}
            maxForce={plot.maxForce}
            section={plot.section}
            lengthUnit={plot.lengthUnit}
            forceUnit={plot.forceUnit}
          />
        </div>
      </div>
      </LessonFigure>
    );
  }
  return null;
}

function Block({
  block,
  checkpointState,
  courseId,
  lessonId,
}: {
  block: LessonBlock;
  checkpointState?: Record<string, CheckpointState>;
  courseId?: string;
  lessonId?: string;
}) {
  switch (block.kind) {
    case "heading":
      return <h3 className="mt-2 text-base font-semibold tracking-tight">{block.text}</h3>;

    case "prose":
      return <p className="text-[0.95rem] leading-relaxed text-muted">{richText(block.text)}</p>;

    case "callout": {
      const c = CALLOUT[block.tone];
      return (
        <div className={`flex gap-3 rounded-lg border px-4 py-3 ${c.cls}`}>
          <Icon name={c.icon} size={17} className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{block.title ?? c.label}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-text/90">{richText(block.text)}</p>
          </div>
        </div>
      );
    }

    case "math":
      return (
        <figure className="rounded-lg border border-border bg-surface-2/50 px-4 py-3">
          <div className="overflow-x-auto">
            <Math display className="block text-text">
              {block.latex}
            </Math>
          </div>
          {block.caption ? (
            <figcaption className="mt-1.5 text-xs text-faint">{block.caption}</figcaption>
          ) : null}
        </figure>
      );

    case "params":
      return (
        <div className="rounded-lg border border-border bg-surface p-4">
          <ParametersTable parameters={block.parameters} />
        </div>
      );

    case "figure":
      return (
        <figure>
          {block.title ? (
            <figcaption className="mb-2 text-xs font-medium text-faint">{block.title}</figcaption>
          ) : null}
          <PlotFigure plot={block.plot} />
          {block.caption ? (
            <figcaption className="mt-2 text-xs leading-relaxed text-faint">{block.caption}</figcaption>
          ) : null}
        </figure>
      );

    case "worked":
      return (
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-faint">
            <Icon name="cpu" size={14} />
            Worked calculation from the verified engine
          </div>
          <VerifiablePanel example={block.example} />
          {block.note ? (
            <p className="mt-2 text-xs leading-relaxed text-faint">{block.note}</p>
          ) : null}
        </div>
      );

    case "checkpoint": {
      // Resolved against the bundled engine example at render time; an
      // unresolvable reference drops the block rather than showing a broken
      // check (same rule as figure/worked).
      const data = resolveCheckpoint(block);
      if (!data) return null;
      return (
        <CheckpointBlock
          data={data}
          courseId={courseId ?? ""}
          lessonId={lessonId ?? ""}
          initial={checkpointState?.[block.key] ?? { correct: false, attempts: 0 }}
        />
      );
    }

    default:
      return null;
  }
}

export function LessonContent({
  blocks,
  checkpointState,
  courseId,
  lessonId,
}: {
  blocks: LessonBlock[];
  checkpointState?: Record<string, CheckpointState>;
  courseId?: string;
  lessonId?: string;
}) {
  return (
    <div className="space-y-5">
      {blocks.map((block, i) => (
        <Block key={i} block={block} checkpointState={checkpointState} courseId={courseId} lessonId={lessonId} />
      ))}
    </div>
  );
}
