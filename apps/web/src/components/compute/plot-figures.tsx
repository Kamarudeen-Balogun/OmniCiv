import type { ReactNode } from "react";
import type { PlotSpec } from "@/lib/compute/types";
import { MohrCircle } from "./MohrCircle";
import { BeamDiagram } from "./BeamDiagram";
import { PlasticityCasagrande, FlowLine } from "./PlasticityChart";
import { CompactionCurve } from "./CompactionCurve";
import { GradingCurve } from "./GradingCurve";
import { ShearEnvelope } from "./ShearEnvelope";
import { RcSection } from "./RcSection";
import { ShearTruss } from "./ShearTruss";
import { ChannelSection } from "./ChannelSection";
import { ConcreteStrengthBar } from "./ConcreteStrengthBar";
import { TraversePlot } from "./TraversePlot";
import { VerticalCurvePlot } from "./VerticalCurvePlot";
import { DoSagPlot } from "./DoSagPlot";
import { HydraulicJumpPlot } from "./HydraulicJumpPlot";
import { CircularCurvePlot, CircularCurveSchedule } from "./CircularCurvePlot";
import { ColumnCurve } from "./ColumnCurve";
import { RcInteraction } from "./RcInteraction";
import { BearingCapacityChart } from "./BearingCapacityChart";
import { EarthPressureDiagram, GravityWallSchematic } from "./EarthPressureChart";
import { SlopeFsCurve, SlopeSlicesSchematic } from "./SlopeStabilityChart";
import { HorizontalCurveChart } from "./HorizontalCurveChart";
import {
  ConsolidationCompressionCurve,
  ConsolidationRateCurve,
  ConsolidationLayerSchematic,
} from "./ConsolidationChart";
import { PipeFlowMoodyChart, PipeFlowSystemChart } from "./PipeFlowChart";
import { SedimentationChart } from "./SedimentationChart";
import { LevelProfileChart } from "./LevelProfileChart";
import { TrussDiagram } from "./TrussDiagram";
import { FrameDiagram } from "./FrameDiagram";
import { Frame3DView } from "./Frame3DView";
import { RcSection3D } from "./RcSection3D";
import { ShearTruss3D } from "./ShearTruss3D";
import { RcColumn3D } from "./RcColumn3D";
import { ChannelSection3D } from "./ChannelSection3D";
import { Wall3D } from "./Wall3D";
import { Slope3D } from "./Slope3D";
import { Layer3D } from "./Layer3D";
import { FootingSection } from "./FootingSection";
import { FootingPlan } from "./FootingPlan";
import { FootingPlan3D } from "./FootingPlan3D";
import { Footing3D } from "./Footing3D";
import { beamPlotToFramePlot, trussPlotToFramePlot } from "@/lib/compute/plot-to-frame";
import { Sci } from "./Sci";

/**
 * A single, self-contained figure ready to frame: its own title (so figures of
 * a multi-graph test are clearly differentiated), a caption, and the rendered
 * plot node. Some tests emit more than one figure — the Atterberg test yields a
 * plasticity chart AND a flow line — and each figure gets its own frame, so it
 * enlarges and downloads on its own.
 */
export type PlotFigure = {
  id: string;
  title: string;
  caption: ReactNode;
  /** Wide figures (the beam trio) render full-width with horizontal scroll. */
  wide?: boolean;
  /**
   * Figure group (GUARDRAILS.md §9): the 2D figure(s) and the 3D sibling of
   * one PlotSpec share a `group` id, and `FigureGroup` shows one view at a
   * time behind the 2D/3D switch instead of stacking them. `view` marks
   * which side a figure is (ungrouped figures are 2D-only by definition);
   * `variantLabel` names a 2D variant inside a multi-variant group (the
   * frame's Elevation | Moment | Shear | Deflection row).
   */
  group?: string;
  view?: "2d" | "3d";
  variantLabel?: string;
  node: ReactNode;
};

/**
 * Group a plot's figures for display: consecutive figures sharing a `group`
 * id become one group (shown behind one 2D/3D switch); figures without a
 * group stay singletons and render as before, with no toggle.
 */
export function groupFigures(figures: PlotFigure[]): PlotFigure[][] {
  const groups: PlotFigure[][] = [];
  for (const f of figures) {
    const last = groups[groups.length - 1];
    if (f.group && last && last[0].group === f.group) last.push(f);
    else groups.push([f]);
  }
  return groups;
}

/**
 * Map a compute-engine plot spec to the figures it should render. This is the
 * one place that knows how each `PlotSpec.kind` becomes on-screen graphics —
 * shared by the analysis panel and (later) the report builder, so a figure
 * looks and labels identically wherever it appears.
 */
export function plotFigures(plot: PlotSpec): PlotFigure[] {
  switch (plot.kind) {
    case "mohr_circles": {
      // A CU test yields TWO envelopes (effective σ′ and total σ). We draw them
      // as two separate, self-contained figures — never overlaid — so each can
      // be read and checked on its own.
      const dual = Array.isArray(plot.totalCircles) && plot.totalCircles.length > 0;
      const figures: PlotFigure[] = [
        {
          id: "mohr-effective",
          title: dual ? "Mohr circles — effective stresses (σ′)" : "Mohr circles & failure envelope",
          caption: dual ? (
            <>
              Effective stresses σ′ = σ − u, one circle per specimen. The design envelope
              τ = c′ + σ′·tan φ′ is a least-squares fit tangent to them; dots mark the stress state
              on the failure plane.
            </>
          ) : (
            <>
              Each circle is one triaxial test; the envelope τ = c′ + σ′·tan φ′ is tangent to them.
              Dots mark the stress state on the failure plane.
            </>
          ),
          node: (
            <MohrCircle circles={plot.circles} phi={plot.phi} cohesion={plot.cohesion} unit={plot.unit} />
          ),
        },
      ];
      if (dual) {
        figures.push({
          id: "mohr-total",
          title: "Mohr circles — total stresses (σ)",
          caption: (
            <>
              Total stresses σ (not reduced by the pore pressure u). The total envelope
              τ = <Sci>c_cu</Sci> + σ·tan <Sci>φ_cu</Sci> is a least-squares fit tangent to these
              circles — drawn separately from the effective plot above so each envelope reads on its own.
            </>
          ),
          node: (
            <MohrCircle
              circles={plot.totalCircles!}
              phi={plot.phiTotal ?? 0}
              cohesion={plot.cohesionTotal ?? 0}
              unit={plot.unit}
              sigmaSymbol="σ"
              phiSymbol={{ base: "φ", sub: "cu" }}
              cohesionSymbol={{ base: "c", sub: "cu" }}
            />
          ),
        });
      }
      return figures;
    }

    case "beam_diagram": {
      // Two figures: the 2D loading/SFD/BMD/deflection diagram, then the same
      // beam in 3D — a single beam is a single-member frame, so it gets the
      // same interactive 3D view as frame results (Task 3: 2D + 3D everywhere
      // a member diagram exists). The 3D figure maps the engine's own sampled
      // V(x)/M(x)/δ(x) onto frame members; see plot-to-frame.ts.
      const beamFrame = beamPlotToFramePlot(plot);
      return [
        {
          id: "beam-diagram",
          title: "Loading, shear-force & bending-moment diagrams",
          wide: true,
          group: "beam",
          view: "2d",
          caption: (
            <>
              Reactions from static equilibrium (or, for an indeterminate beam, the compatibility
              method); V(x) and M(x) sampled along the span. The bending moment follows the civil
              convention — sagging is positive, drawn on the tension side. The marked peak is the exact
              maximum (at a load point or a zero-shear point), not read off the curve. When the flexural
              rigidity EI is given, the deflected shape δ(x) is drawn below with its maximum marked.
            </>
          ),
          node: (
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
          ),
        },
        ...(beamFrame
          ? [
              {
                id: "beam-3d",
                title: "Beam — 3D view",
                wide: true,
                group: "beam",
                view: "3d" as const,
                caption: (
                  <>
                    The same beam in 3D, as a single-member frame: drag to orbit, or use Front / Iso /
                    Top / Side. Colour by moment, shear, axial or deflection — the ribbons are the same
                    SFD/BMD as the 2D diagram above, and the label at each peak is the exact engine
                    value. A beam carries no axial force, so that mode reads zero; deflection colours
                    only when EI was given. Distributed loads are drawn in the 2D diagram above — their
                    effect is in the ribbons here. Every value is the engine&apos;s; the view computes
                    nothing.
                  </>
                ),
                node: <Frame3DView plot={beamFrame} />,
              },
            ]
          : []),
      ];
    }

    case "plasticity_chart":
      // Two distinct figures — each framed, enlarged and downloaded on its own.
      return [
        {
          id: "plasticity-chart",
          title: "Casagrande plasticity chart",
          caption: (
            <>
              The soil plots at (<Sci>w_L</Sci>, <Sci>I_P</Sci>) against the Casagrande A-line — clay
              above, silt below; the <Sci>w_L</Sci> = 50 line splits low from high plasticity. Its
              position fixes the USCS group symbol.
            </>
          ),
          node: (
            <PlasticityCasagrande
              point={plot.point}
              classification={plot.classification}
              aLine={plot.aLine}
              uLine={plot.uLine}
            />
          ),
        },
        {
          id: "flow-line",
          title: "Flow line — liquid-limit determination",
          caption: (
            <>
              The four Casagrande-cup trials in water-content vs log₁₀(blows) space, with the least-squares
              flow line. The liquid limit is the water content read off that line at N = 25 blows.
            </>
          ),
          node: <FlowLine points={plot.flow.points} fit={plot.flow.fit} ll={plot.flow.ll} />,
        },
      ];

    case "compaction_curve":
      return [
        {
          id: "compaction-curve",
          title: "Compaction curve & zero-air-voids line",
          caption: (
            <>
              Each point is one compacted specimen reduced to a dry density; the fitted curve peaks at the
              maximum dry density and optimum moisture content. The dashed line is the zero-air-voids ceiling
              (S = 100 %) — the peak must lie below it.
            </>
          ),
          node: (
            <CompactionCurve
              points={plot.points}
              fit={plot.fit}
              peak={plot.peak}
              zav={plot.zav}
              unit={plot.unit}
            />
          ),
        },
      ];

    case "grading_curve":
      return [
        {
          id: "grading-curve",
          title: "Grading curve (particle-size distribution)",
          caption: (
            <>
              Percent passing against particle size on a log scale. Crosshairs mark D₁₀/D₃₀/D₆₀ — the sizes
              at 10/30/60 % passing — which set Cᵤ and C𝒸. Dashed dividers split gravel, sand and fines.
            </>
          ),
          node: (
            <GradingCurve
              points={plot.points}
              dValues={plot.dValues}
              fractions={plot.fractions}
              boundaries={plot.boundaries}
              unit={plot.unit}
            />
          ),
        },
      ];

    case "shear_envelope":
      return [
        {
          id: "shear-envelope",
          title: "Failure envelope (peak strength)",
          caption: (
            <>
              Each dot is one specimen sheared at a normal stress σₙ; the fitted line τ = c + σₙ·tan φ is the
              Mohr–Coulomb envelope. Its slope gives the friction angle φ and its τ-axis intercept the
              cohesion c.
            </>
          ),
          node: <ShearEnvelope points={plot.points} fit={plot.fit} unit={plot.unit} />,
        },
      ];

    case "rc_section":
      return [
        {
          id: "rc-section",
          title: "Section, stress block & internal couple",
          group: "rc-section",
          view: "2d",
          caption: (
            <>
              The neutral axis sits at depth x; concrete above it carries a rectangular stress block
              {plot.code === "BS8110" ? (
                <>
                  {" "}
                  0.67·<Sci>f_cu/γ_m</Sci> over depth 0.9x
                </>
              ) : plot.code === "ACI" ? (
                <>
                  {" "}
                  0.85·<Sci>f′_c</Sci> over depth β₁c
                </>
              ) : (
                <>
                  {" "}
                  η·<Sci>f_cd</Sci> over depth λx
                </>
              )}
              . Its resultant <Sci>F_c</Sci>{" "}
              balances the steel tension <Sci>F_s</Sci>
              {plot.AsPrime ? <> (with compression steel <Sci>F_sc</Sci> at d′)</> : null} — equilibrium the engine
              solved — and <Sci>M_Rd</Sci> is that couple over the lever arm z
              {plot.code === "ACI" && plot.phi != null ? <>, reduced by φ = {plot.phi.toFixed(2)}</> : null}.
            </>
          ),
          node: (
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
          ),
        },
        {
          // The same section extruded 1 m (a stated nominal length — the
          // payload carries no beam length or bar layout). The prism is
          // drawn to the effective depth d; the blue block is the stress
          // block over its depth (λx / 0.9x / β₁c by code); the bars are
          // schematic, at d and d′.
          id: "rc-section-3d",
          title: "Section — 3D view",
          group: "rc-section",
          view: "3d",
          caption: (
            <>
              The same section in 3D, extruded 1 m — a stated nominal length, since the payload carries no
              beam length or bar layout. The concrete prism is drawn to the effective depth d; the blue
              block is the stress block over{" "}
              {plot.code === "BS8110" ? "0.9x" : plot.code === "ACI" ? "β₁c" : "λx"} = {plot.lambdaX.toFixed(1)} {plot.lengthUnit}; the bars are
              schematic, at d (tension) and d′ (compression), not a real cage. Every dimension is the
              engine&apos;s; drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <RcSection3D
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
          ),
        },
      ];

    case "shear_truss":
      return [
        {
          id: "shear-truss",
          // BS 8110 has no strut-and-tie truss (no θ; its V_Rd,max is the
          // v ≤ min(0.8·f_cu, 5) cap, not a strut-crushing limit) — its title
          // and caption say so, and the engine's §3.4.5 wording (v = V/(b_v·d),
          // v_c Table 3.8, links Table 3.7) is what the caption states instead.
          title: plot.code === "BS8110" ? "Shear model — concrete and vertical links" : "Shear model — strut-and-tie truss",
          group: "shear-truss",
          view: "2d",
          caption: plot.code === "BS8110" ? (
            <>
              Shear is carried by the concrete and the vertical links over the effective depth d: the
              concrete alone resists the design shear stress <Sci>v_c</Sci> (Table 3.8), and the links
              supply <Sci>v_s</Sci> = <Sci>V_s</Sci>/(<Sci>b_v</Sci>·d) under the Table 3.7 link
              requirement, within the v ≤ min(0.8·<Sci>f_cu</Sci>, 5) N/mm² limit. There is no strut
              angle in this model — the truss drawing is schematic.
            </>
          ) : (
            <>
              Shear is carried by an internal truss over the lever arm z: the top compression chord and the
              bottom tension chord (the longitudinal steel) sit z apart, the inclined concrete struts run at
              {plot.thetaDeg != null ? <> the strut angle θ = {plot.thetaDeg.toFixed(1)}°</> : <> 45°</>}, and the
              vertical links are the ties. {plot.code === "ACI" ? <><Sci>φV_n</Sci> = <Sci>V_c</Sci> + <Sci>V_s</Sci> is the concrete plus stirrup contribution</> : <>The links are sized at the flattest strut the web-crushing limit <Sci>V_Rd,max</Sci> allows, minimising steel</>}.
            </>
          ),
          node: (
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
          ),
        },
        {
          // The same strut-and-tie truss extruded across the web width bw —
          // the extrusion is honest (bw is in the payload). A representative
          // 4-panel length; the payload carries no beam length. For BS 8110
          // the truss is schematic only (no strut angle), so the 3D caption
          // says so instead of naming an angle.
          id: "shear-truss-3d",
          title: "Shear model — 3D view",
          group: "shear-truss",
          view: "3d",
          caption: plot.code === "BS8110" ? (
            <>
              The same model in 3D, extruded across the web width b_w = {plot.bw} {plot.lengthUnit} — no
              nominal depth here, b_w is in the payload. Top compression chord and bottom tension chord z ={" "}
              {plot.z.toFixed(0)} {plot.lengthUnit} apart, concrete and vertical link ties — no strut angle
              under BS 8110. A representative 4-panel length; drag to orbit, or use Front / Iso / Top / Side.
            </>
          ) : (
            <>
              The same truss in 3D, extruded across the web width b_w = {plot.bw} {plot.lengthUnit} — no
              nominal depth here, b_w is in the payload. Top compression chord and bottom tension chord z ={" "}
              {plot.z.toFixed(0)} {plot.lengthUnit} apart, concrete struts at{" "}
              {plot.thetaDeg != null ? <>θ = {plot.thetaDeg.toFixed(1)}°</> : <>45°</>}, vertical link ties.
              A representative 4-panel length; drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <ShearTruss3D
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
              // The truss is ~6:1 long-to-tall; a 640×420 frame leaves it a
              // small strip in a tall white card. A 640×280 frame fits the
              // truss and keeps its labels legible.
              width={640}
              height={280}
            />
          ),
        },
      ];

    case "channel_section":
      return [
        {
          id: "channel-section",
          title: "Channel section & hydraulic properties",
          group: "channel",
          view: "2d",
          caption: (
            <>
              The shaded water body reaches the normal depth y; the heavy line is the wetted perimeter P — the
              bed and side slopes for an open channel, or the bore arc below the surface for a circular pipe —
              that resists the flow. The hydraulic radius R = A/P feeds Manning&apos;s equation, and the Froude
              number Fr = V/√(g·A/T) classifies the regime (Fr &lt; 1 subcritical).
            </>
          ),
          node: (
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
          ),
        },
        {
          // The same section extruded along a 1 m reach (stated nominal —
          // the payload carries no reach length). The blue prism is the
          // water body at normal depth y.
          id: "channel-section-3d",
          title: "Channel section — 3D view",
          group: "channel",
          view: "3d",
          caption: (
            <>
              The same section in 3D, extruded along a 1 m reach — a stated nominal length, since the
              payload carries no reach. The blue prism is the water body at normal depth y = {plot.y}{" "}
              {plot.lengthUnit}; its boundary faces are the wetted perimeter P ={" "}
              {plot.wettedPerimeter.toFixed(2)} {plot.lengthUnit}. Drag to orbit, or use Front / Iso / Top /
              Side.
            </>
          ),
          node: (
            <ChannelSection3D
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
          ),
        },
      ];

    case "concrete_strength":
      return [
        {
          id: "concrete-strength",
          title: "Specimen strengths vs mean, characteristic & target",
          caption: (
            <>
              Each bar is one specimen&apos;s compressive strength <Sci>f_c</Sci> = P/A. The lines mark the
              sample mean <Sci>f_cm</Sci>, the estimated characteristic strength <Sci>f_ck</Sci> = <Sci>f_cm</Sci>{" "}
              − k·s (the 5% lower fractile), and — when a class is specified — the target <Sci>f_ck</Sci> the
              concrete must clear under the BS EN 206 criteria. The governing (lowest) specimen is drawn
              slightly darker.
            </>
          ),
          node: (
            <ConcreteStrengthBar
              bars={plot.bars}
              mean={plot.mean}
              characteristic={plot.characteristic}
              target={plot.target}
              unit={plot.unit}
            />
          ),
        },
      ];

    case "traverse":
      return [
        {
          id: "traverse-plan",
          title: plot.withheld ? "Traverse plan — raw ring only (adjustment withheld)" : "Traverse plan — raw vs Bowditch-adjusted",
          caption: plot.withheld ? (
            <>
              Drawn to scale in plan coordinates (easting → right, northing → up). The dashed ring is the raw
              survey; its last leg misses the start by the linear misclosure <Sci>e</Sci> (the short heavy
              segment). No adjusted polygon is shown: the raw closure failed the project limit, so the
              adjustment was withheld — these coordinates are not accepted survey output. Investigate the
              booking and re-observe before any adjustment is claimed.
            </>
          ) : (
            <>
              Drawn to scale in plan coordinates (easting → right, northing → up). The dashed ring is the raw
              survey; its last leg misses the start by the linear misclosure <Sci>e</Sci> (the short heavy
              segment). The solid, filled polygon is the Bowditch-adjusted traverse, which closes exactly — its
              shaded interior is the enclosed area. Every coordinate comes from the engine; the gap you see IS
              the misclosure, not an artistic exaggeration.
            </>
          ),
          node: (
            <TraversePlot
              adjusted={plot.adjusted}
              raw={plot.raw}
              start={plot.start}
              misclosure={plot.misclosure}
              unit={plot.unit}
            />
          ),
        },
      ];

    case "vertical_curve":
      return [
        {
          id: "vertical-curve-profile",
          title: `Vertical curve profile — ${plot.curveType}`,
          caption: (
            <>
              The dashed lines are the two grade tangents, meeting at the PVI; the solid line is the equal-tangent
              parabola the engine sampled. The {plot.curveType === "crest" ? "high" : "low"} point marked in colour is
              the turning point, with guides dropped to both axes so its station and elevation read straight off the
              gridlines. Station and elevation use independent scales — the vertical scale is exaggerated, as a road
              profile conventionally is, since the curve is long and shallow.
            </>
          ),
          node: (
            <VerticalCurvePlot
              curveType={plot.curveType}
              stationUnit={plot.stationUnit}
              elevationUnit={plot.elevationUnit}
              bvc={plot.bvc}
              pvi={plot.pvi}
              evc={plot.evc}
              turning={plot.turning}
              profile={plot.profile}
            />
          ),
        },
      ];

    case "do_sag":
      return [
        {
          id: "do-sag-profile",
          title: "Dissolved-oxygen sag curve (Streeter–Phelps)",
          caption: (
            <>
              The dashed line is the saturation level <Sci>DO_sat</Sci>; the solid curve is the DO the engine
              sampled downstream — drawn down by microbial oxygen demand faster than the surface reaerates, then
              recovering. The point marked in colour is the critical (sag-bottom) state <Sci>DO_min</Sci>, with the
              critical deficit <Sci>D_c</Sci> shown as the gap from saturation and guides dropped to both axes so the
              critical time reads straight off the gridlines.
              {plot.velocity != null && plot.criticalDistance != null ? (
                <> The top axis maps travel time to distance below the outfall, so the sag reaches its worst at{" "}
                <Sci>x_c</Sci> downstream.</>
              ) : null}
            </>
          ),
          node: (
            <DoSagPlot
              timeUnit={plot.timeUnit}
              doUnit={plot.doUnit}
              doSat={plot.doSat}
              initial={plot.initial}
              critical={plot.critical}
              velocity={plot.velocity}
              distanceUnit={plot.distanceUnit}
              criticalDistance={plot.criticalDistance}
              profile={plot.profile}
            />
          ),
        },
      ];

    // hydraulic_jump: figure is wired in compute Batch-1 Commit 4. Its type sits
    // in the PlotSpec union and this case renders the specific-energy diagram.
    case "hydraulic_jump":
      return [
        {
          id: "hydraulic-jump-energy",
          title: "Specific-energy diagram & the jump",
          caption: (
            <>
              The C-shaped curve is the specific energy <Sci>E</Sci> = y + q²/(2g·y²) the discharge needs at
              each depth; the two limbs meet at the critical nose (<Sci>E_min</Sci>, <Sci>y_c</Sci>), the least
              energy the flow can pass at. The jump carries the stream from the supercritical approach{" "}
              <Sci>y_1</Sci> on the lower limb up to its sequent depth <Sci>y_2</Sci> on the subcritical limb;
              the horizontal gap between the two states is the head the jump destroys,{" "}
              <Sci>{"\\Delta E"}</Sci> = <Sci>E_1</Sci> − <Sci>E_2</Sci>. Every point is from the engine — the
              gap you see IS the energy loss, drawn to scale.
            </>
          ),
          node: (
            <HydraulicJumpPlot
              depthUnit={plot.depthUnit}
              energyUnit={plot.energyUnit}
              critical={plot.critical}
              upstream={plot.upstream}
              downstream={plot.downstream}
              energyLoss={plot.energyLoss}
              jumpType={plot.jumpType}
              curve={plot.curve}
            />
          ),
        },
      ];

    case "circular_curve":
      // Two framed figures: the to-scale plan of the curve, then the setting-out
      // schedule the field party pegs from — each enlarges and downloads on its own.
      return [
        {
          id: "circular-curve-plan",
          title: "Circular curve — plan (set out by deflection angles)",
          caption: (
            <>
              Drawn to one uniform scale so the circle reads true. The heavy arc is the curve PC → PT
              (radius <Sci>R</Sci>, central angle Δ at the centre O); the dashed straights are the back and
              forward tangents (each length <Sci>T</Sci>) meeting at the apex PI, and the thin line PC → PT is
              the long chord <Sci>C</Sci>. On the bisector, the external distance <Sci>E</Sci> (MC → PI) and the
              mid-ordinate <Sci>M</Sci> (chord → MC) are highlighted. Small circles are the whole-chainage pegs.
              Every coordinate is the engine&apos;s — nothing is derived in the drawing.
            </>
          ),
          node: (
            <CircularCurvePlot
              lengthUnit={plot.lengthUnit}
              radius={plot.radius}
              deflectionAngle={plot.deflectionAngle}
              center={plot.center}
              pc={plot.pc}
              pt={plot.pt}
              pi={plot.pi}
              mc={plot.mc}
              chordMid={plot.chordMid}
              arc={plot.arc}
              pegs={plot.pegs}
              external={plot.external}
              midOrdinate={plot.midOrdinate}
            />
          ),
        },
        {
          id: "circular-curve-schedule",
          title: "Setting-out schedule (deflection angles from the back tangent)",
          caption: (
            <>
              The table the theodolite party works from: for each peg its chainage, the arc distance <Sci>l</Sci>{" "}
              from PC, the deflection angle δ (decimal and d°m′s″) turned from the back tangent, and the chord from
              PC. Each δ is (<Sci>l</Sci>/<Sci>L</Sci>)·(Δ/2), so the last row closes exactly on Δ/2 at PT — the
              built-in field check.
            </>
          ),
          node: <CircularCurveSchedule lengthUnit={plot.lengthUnit} pegs={plot.pegs} />,
        },
      ];

    case "column_curve":
      return [
        {
          id: "column-curve",
          title: plot.normalized ? "Buckling curve — reduction χ vs slenderness λ̄" : "Euler critical stress vs slenderness λ",
          caption: plot.normalized ? (
            <>
              This column placed on the buckling envelope. The faint dashed line is the ideal Euler branch
              χ = 1/λ̄²; the flat <Sci>{"\\chi = 1"}</Sci> line is the yield (squash) cap a real column can never
              exceed. The heavy line is the {plot.curve === "aisc" ? "AISC 360 §E3" : "EC3 §6.3.1"} reduction
              curve — the design resistance after imperfections and yielding, always tucked under both. The marked
              point is the analysed column at (λ̄, χ); every point is the engine&apos;s.
            </>
          ) : (
            <>
              The Euler hyperbola σ_cr = π²E/λ²: the ideal elastic critical stress falls with slenderness. The
              low-slenderness end shoots off the top of the frame (clipped) because Euler over-predicts there — a
              real column yields first. The marked point is this column at (λ, σ_cr); supply a yield strength to
              switch to the normalised χ–λ̄ design curve.
            </>
          ),
          node: (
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
          ),
        },
      ];

    case "rc_interaction": {
      const hasSection =
        (plot.shape === "circular" ? plot.D != null && plot.D > 0 : plot.b != null && plot.h != null);
      const sectionLabel =
        plot.shape === "circular"
          ? `diameter D = ${plot.D}`
          : `b × h = ${plot.b} × ${plot.h}`;
      return [
        {
          id: "rc-interaction",
          title: "Axial–moment (N–M) interaction diagram",
          group: "rc-interaction",
          view: "2d",
          caption: (
            <>
              The strength envelope of this {plot.shape} section under the {plot.code === "BS8110" ? "BS 8110" : plot.code === "ACI" ? "ACI 318" : "EC2"} code:
              every point is a different neutral-axis depth, from pure tension up to the squash load <Sci>N_0</Sci>. The
              widest point is the balanced point, where the extreme steel yields just as the concrete crushes. The marked
              point is {plot.mode === "check" ? "the factored demand (N_Ed, M_Ed)" : "this column's capacity M_Rd at the axial demand N_Ed"} —
              {plot.mode === "check" ? " inside the envelope means it is safe." : " the ordinate of the envelope at that axial level."} Every
              point is the engine&apos;s.
            </>
          ),
          node: (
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
          ),
        },
        ...(hasSection
          ? [
              {
                // The column section behind the envelope, extruded 1 m (a
                // stated nominal length). No steel cage — no bar data in
                // the payload.
                id: "rc-interaction-3d",
                title: "Column section — 3D view",
                group: "rc-interaction",
                view: "3d" as const,
                caption: (
                  <>
                    The column section behind the envelope in 3D — {sectionLabel} mm, extruded 1 m (a stated
                    nominal length, since the payload carries no column length). No steel cage is drawn: the
                    payload carries no bar data. The N–M envelope in the 2D figure is the strength of this
                    section. Drag to orbit, or use Front / Iso / Top / Side.
                  </>
                ),
                node: (
                  <RcColumn3D
                    code={plot.code}
                    shape={plot.shape}
                    b={plot.b}
                    h={plot.h}
                    D={plot.D}
                    lengthUnit="mm"
                  />
                ),
              },
            ]
          : []),
      ];
    }

    case "bearing_capacity": {
      const hasFooting = plot.Df != null && plot.Df > 0;
      const planLabel =
        plot.shape === "rectangular" && plot.L != null
          ? `B × L = ${plot.B} × ${plot.L} ${plot.bUnit}`
          : plot.shape === "circular"
            ? `⌀ ${plot.B} ${plot.bUnit}`
            : plot.shape === "square"
              ? `${plot.B} × ${plot.B} ${plot.bUnit}`
              : `${plot.B} ${plot.bUnit} × 1 m (per metre run)`;
      return [
        {
          id: "bearing-capacity",
          title:
            plot.mode === "footing_size"
              ? "Bearing capacity vs footing width — sizing the footing"
              : "Bearing capacity vs footing width & the three-term split",
          caption: (
            <>
              The curve is the {plot.method === "terzaghi" ? "Terzaghi" : plot.method === "ec7" ? "EC7 design" : "Meyerhof"}{" "}
              {plot.method === "ec7" ? <><Sci>q_Rd</Sci></> : <><Sci>q_ult</Sci></>} of this {plot.shape} footing swept
              against its width B — capacity grows with size because the surcharge and self-weight terms both scale up. The
              marked point is {plot.mode === "footing_size" ? <>the smallest width that carries the load — the <b>required B</b></> : <>the width you gave</>},
              with guides dropped to both axes. The stacked bar at right splits that {plot.method === "ec7" ? "resistance" : "capacity"} into the
              three physical contributions of q = c·<Sci>N_c</Sci> + q·<Sci>N_q</Sci> + ½γB·<Sci>N_γ</Sci> — cohesion,
              surcharge (embedment) and self-weight — to the same scale, so you can read which term governs. Every point is
              the engine&apos;s.
            </>
          ),
          node: (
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
          ),
        },
        // Footing section + 3D block — only when the founding depth is in
        // the plot (engine plots carry Df/L since Dec 2026; older stored
        // runs show the chart alone). The slab thickness is schematic.
        ...(hasFooting
          ? [
              {
                id: "footing-section",
                title: "Footing section — founding depth",
                group: "footing",
                view: "2d" as const,
                caption: (
                  <>
                    The footing at its founding depth: ground level at the top, founding level D_f ={" "}
                    {plot.Df} {plot.bUnit} below, footing {planLabel}. The slab thickness is schematic — the
                    engine gives B, D_f and L, not the footing&apos;s structural depth.
                  </>
                ),
                node: (
                  <FootingSection
                    method={plot.method}
                    shape={plot.shape}
                    mode={plot.mode}
                    B={plot.B}
                    Df={plot.Df}
                    L={plot.L}
                    qUnit={plot.qUnit}
                    bUnit={plot.bUnit}
                  />
                ),
              },
              {
                id: "footing-3d",
                title: "Footing — 3D view",
                group: "footing",
                view: "3d" as const,
                caption: (
                  <>
                    The footing block ({planLabel}) at founding depth D_f = {plot.Df} {plot.bUnit} in 3D.
                    The soil is drawn short of the founding level to reveal the footing slab, whose
                    thickness is schematic. Drag to orbit, or use Front / Iso / Top / Side.
                  </>
                ),
                node: (
                  <Footing3D
                    method={plot.method}
                    shape={plot.shape}
                    mode={plot.mode}
                    B={plot.B}
                    Df={plot.Df}
                    L={plot.L}
                    bUnit={plot.bUnit}
                  />
                ),
              },
            ]
          : []),
      ];
    }

    case "footing_plan": {
      const codeLabel = plot.code === "BS8110" ? "BS 8110" : plot.code === "ACI" ? "ACI 318" : "EC2";
      const punchSymbol = plot.code === "ACI" ? "b_o" : "u_1";
      const punchClause =
        plot.code === "BS8110"
          ? "the first perimeter at 1.5d (BS 8110-1 §3.7.7)"
          : plot.code === "ACI"
            ? "the critical perimeter at d/2 (ACI 318 §22.6)"
            : "the control perimeter at 2d (EC2 §6.4)";
      const bendingClause =
        plot.code === "BS8110"
          ? "§3.11.2.2"
          : plot.code === "ACI"
            ? "§13.2.7.1"
            : "§6.1";
      const onewayClause =
        plot.code === "BS8110"
          ? "§3.11.3.3"
          : plot.code === "ACI"
            ? "§13.2.7.2"
            : "§6.2.2";
      const punchOutside = plot.punchWidth > plot.B || plot.punchLength > plot.L;
      const onewayOutsideB = !plot.onewayInsideB;
      const onewayOutsideL = !plot.onewayInsideL;
      const punchWord =
        plot.code === "EC2"
          ? "control perimeter"
          : plot.code === "ACI"
            ? "critical perimeter"
            : "punching perimeter";
      return [
        {
          id: "footing-plan",
          title: "Footing plan — column, bending and shear sections",
          group: "footing-plan",
          view: "2d",
          caption: (
            <>
              Plan of the {plot.B} × {plot.L} {plot.unit} pad under the {plot.bc} × {plot.hc} {plot.unit}{" "}
              column ({codeLabel}
              {plot.code === "BS8110" ? " §3.11" : plot.code === "ACI" ? " Ch. 13" : " §6"}). The column
              outline is the bending section — the moment <Sci>M</Sci> = {plot.mFace} kN·m/m is taken at
              the column face ({bendingClause}). The dotted lines are the one-way shear section at d ={" "}
              {plot.d} {plot.unit} from the face ({onewayClause}); the dashed rectangle is the punching
              perimeter <Sci>{punchSymbol}</Sci> = {plot.punchPerimeter} {plot.unit} — {punchClause}.
              Applied pressure <Sci>q</Sci> = {plot.qApplied} kPa, required steel <Sci>A_s</Sci> ={" "}
              {plot.asReq} mm²/m, utilisation <Sci>U</Sci> = {plot.utilisation}. Every dimension is the
              engine&apos;s.
              {punchOutside && (
                <> The punching perimeter extends beyond the footing edge — the check uses the full
                computed perimeter, not a clipped one.</>
              )}
              {(onewayOutsideB || onewayOutsideL) && (
                <> The one-way section at d from the face falls outside the footing
                {onewayOutsideB && onewayOutsideL
                  ? " in both directions"
                  : onewayOutsideB
                    ? " in the B direction"
                    : " in the L direction"}
                , so it is not drawn there.</>
              )}
            </>
          ),
          node: (
            <FootingPlan
              code={plot.code}
              mode={plot.mode}
              B={plot.B}
              L={plot.L}
              bc={plot.bc}
              hc={plot.hc}
              d={plot.d}
              unit={plot.unit}
              cantileverB={plot.cantileverB}
              cantileverL={plot.cantileverL}
              onewayOffset={plot.onewayOffset}
              onewayInsideB={plot.onewayInsideB}
              onewayInsideL={plot.onewayInsideL}
              punchOffset={plot.punchOffset}
              punchPerimeter={plot.punchPerimeter}
              punchCornerRadius={plot.punchCornerRadius}
              punchWidth={plot.punchWidth}
              punchLength={plot.punchLength}
              qApplied={plot.qApplied}
              mFace={plot.mFace}
              asReq={plot.asReq}
              utilisation={plot.utilisation}
            />
          ),
        },
        {
          // The same footing as a 3D block (GUARDRAILS.md §9): the pad
          // drawn to the overall depth h when the payload carries it,
          // else to the effective depth d (with the disclosure), the
          // column stub rising from it (1 m, stated nominal), and the
          // punching perimeter on the top face. Same payload as
          // the 2D plan; the view computes nothing.
          id: "footing-plan-3d",
          title: "Footing — 3D view",
          group: "footing-plan",
          view: "3d",
          caption: (
            <>
              The same footing in 3D: the {plot.B} × {plot.L} {plot.unit} pad as a block drawn to{" "}
              {plot.h != null ? (
                <>
                  the overall depth h = {plot.h} {plot.unit} (effective depth d = {plot.d} {plot.unit})
                </>
              ) : (
                <>
                  the effective depth d = {plot.d} {plot.unit} — the payload carries no overall depth h
                </>
              )}{" "}
              — with the {plot.bc} × {plot.hc} {plot.unit} column stub rising from it (1 m, stated nominal —
              the payload carries no column height). The dashed outline on the top face is the{" "}
              {punchWord} <Sci>{punchSymbol}</Sci> = {plot.punchPerimeter} {plot.unit} — {punchClause}.
              The one-way shear section at d from the face is drawn in the 2D plan, not here, and no bar
              layout is drawn — the payload carries no bar data. Drag to orbit, or use Front / Iso / Top /
              Side.
              {punchOutside && (
                <> The punching perimeter extends beyond the footing edge — the check uses the full
                computed perimeter, not a clipped one.</>
              )}
            </>
          ),
          node: (
            <FootingPlan3D
              code={plot.code}
              B={plot.B}
              L={plot.L}
              bc={plot.bc}
              hc={plot.hc}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              punchOffset={plot.punchOffset}
              punchPerimeter={plot.punchPerimeter}
              punchCornerRadius={plot.punchCornerRadius}
              punchWidth={plot.punchWidth}
              punchLength={plot.punchLength}
            />
          ),
        },
      ];
    }

    case "earth_pressure": {
      const hasWater = plot.components.water > 1e-6 || plot.profile.some((p) => p.water > 1e-6);
      const hasCrack = plot.zCrack != null && plot.zCrack > 1e-6;
      const coeff = plot.condition === "at_rest" ? <Sci>K_0</Sci> : plot.condition === "passive" ? <Sci>K_p</Sci> : <Sci>K_a</Sci>;
      const figures: PlotFigure[] = [
        {
          id: "earth-pressure",
          title: `Lateral earth pressure on the wall — ${plot.method === "coulomb" ? "Coulomb" : "Rankine"}, ${plot.condition === "at_rest" ? "at-rest" : plot.condition}`,
          caption: (
            <>
              The pressure the backfill exerts on the wall, read down its back: depth <Sci>z</Sci> increases downward,
              lateral pressure <Sci>σ_h</Sci> grows to the right from the wall face. The filled wedge is the effective earth
              pressure <Sci>σ&apos;_h</Sci> = {coeff}·<Sci>σ&apos;_v</Sci>
              {hasCrack ? <> (less the cohesion term 2c{"√"}{coeff}, which opens a tension crack <Sci>z_c</Sci> over the top)</> : null}
              {hasWater ? <>; a water table adds the hydrostatic part <Sci>u</Sci> stacked on top, so earth + water = total</> : null}.
              Its exact integral down the wall is the resultant thrust <Sci>P</Sci> = {plot.resultant.P} {plot.thrustUnit},
              drawn as the arrow at its line of action <Sci>ȳ</Sci> = {plot.resultant.yBar} {plot.depthUnit} above the base.
              Every ordinate is the engine&apos;s.
            </>
          ),
          node: (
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
          ),
        },
      ];
      if (plot.wall) {
        const w = plot.wall;
        figures.push({
          id: "wall-stability",
          title: "Gravity-wall stability — overturning, sliding & base bearing",
          group: "wall",
          view: "2d",
          caption: (
            <>
              The same wall checked as a rigid gravity block. Its self-weight <Sci>W</Sci> = {w.W} {plot.thrustUnit} acts
              down through the centroid while the thrust <Sci>P</Sci> pushes on the back at <Sci>ȳ</Sci>. Moments about the
              toe give the factor of safety against overturning <Sci>FS_ot</Sci> = {w.fsOverturning ?? "∞"} (resisting ÷
              overturning); base friction gives sliding <Sci>FS_sl</Sci> = {w.fsSliding ?? "∞"}. The resultant meets the
              base at eccentricity <Sci>e</Sci> = {w.e} {plot.depthUnit} — within the middle third (<Sci>e</Sci> ≤ B/6 ={" "}
              {(w.B / 6).toFixed(3)}) means no base uplift — and the bearing pressure runs from <Sci>q_toe</Sci> = {w.qToe} to{" "}
              <Sci>q_heel</Sci> = {w.qHeel} {plot.pressureUnit}, drawn as the trapezoid below the footing.
            </>
          ),
          node: (
            <GravityWallSchematic
              wall={w}
              resultant={plot.resultant}
              pressureUnit={plot.pressureUnit}
              depthUnit={plot.depthUnit}
              thrustUnit={plot.thrustUnit}
            />
          ),
        });
        // The wall + backfill extruded 1 m — the per-metre-run the wall is
        // designed for, so this depth is honest, not nominal.
        figures.push({
          id: "wall-3d",
          title: "Gravity wall — 3D view",
          group: "wall",
          view: "3d",
          caption: (
            <>
              The same wall and its backfill in 3D, extruded 1 m — the per-metre-run the wall is designed
              for, so this depth is honest, not nominal. The thrust P = {plot.resultant.P}{" "}
              {plot.thrustUnit} acts at ȳ = {plot.resultant.yBar} {plot.depthUnit} above the base. Drag to
              orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <Wall3D
              wall={w}
              resultant={plot.resultant}
              pressureUnit={plot.pressureUnit}
              depthUnit={plot.depthUnit}
              thrustUnit={plot.thrustUnit}
            />
          ),
        });
      }
      return figures;
    }

    case "slope_stability": {
      const critical = plot.mode === "critical_height";

      if (plot.method === "slices") {
        const fs = plot.fsBishop ?? plot.fsFellenius ?? null;
        const hasSlicesGeom =
          !!plot.ground && plot.ground.length >= 2 && !!plot.circle && !!plot.geom;
        return [
          {
            id: "slope-slices",
            title: "Circular slip by the method of slices — Bishop & Fellenius",
            group: "slope-slices",
            view: "2d",
            caption: (
              <>
                The trial slip circle drawn to scale (equal axes, so it is a true circle): the ground surface, the
                circle through centre <Sci>O</Sci>, and the sliding mass split into vertical slices. Each slice&apos;s
                weight <Sci>W</Sci> drives failure through its down-slope component <Sci>W·sinα</Sci>, while the drained
                strength on its base — cohesion plus friction, less the pore water — resists, all summed around the
                centre. Fellenius sums those directly (<Sci>FS_Fell</Sci> = {plot.fsFellenius ?? "—"}); Bishop&apos;s
                simplified method iterates the slice normal forces (<Sci>FS_Bishop</Sci> = {plot.fsBishop ?? "—"}) and is
                the more accurate — it is always the slightly higher of the two.{" "}
                {fs != null && fs < 1 ? "Here FS < 1: the trial surface is unstable." : "Here FS ≥ 1 on this surface."}{" "}
                Every slice, ordinate and factor of safety is the engine&apos;s.
              </>
            ),
            node: (
              <SlopeSlicesSchematic
                ground={plot.ground}
                circle={plot.circle}
                slices={plot.slices}
                geom={plot.geom}
                fsFellenius={plot.fsFellenius}
                fsBishop={plot.fsBishop}
                lengthUnit={plot.lengthUnit}
              />
            ),
          },
          // The slope and sliding mass extruded 1 m — the per-metre-run the
          // slices analysis assumes.
          ...(hasSlicesGeom
            ? [
                {
                  id: "slope-slices-3d",
                  title: "Circular slip — 3D view",
                  group: "slope-slices",
                  view: "3d" as const,
                  caption: (
                    <>
                      The same slope and sliding mass in 3D, extruded 1 m — the per-metre-run the slices
                      analysis assumes. The slip arc, the slice dividers and FS(Bishop) ={" "}
                      {plot.fsBishop ?? "—"} are the engine&apos;s. Drag to orbit, or use Front / Iso / Top /
                      Side.
                    </>
                  ),
                  node: (
                    <Slope3D
                      ground={plot.ground}
                      circle={plot.circle}
                      slices={plot.slices}
                      geom={plot.geom}
                      fsFellenius={plot.fsFellenius}
                      fsBishop={plot.fsBishop}
                      lengthUnit={plot.lengthUnit}
                    />
                  ),
                },
              ]
            : []),
        ];
      }

      const planar = plot.method === "planar";
      const fs = plot.operating?.FS ?? null;
      return [
        {
          id: "slope-fs-curve",
          title: planar
            ? "Factor of safety vs trial plane angle — Culmann wedge"
            : "Factor of safety vs slope angle — infinite slope",
          caption: (
            <>
              {planar ? (
                <>
                  The factor of safety of a single planar wedge through the toe, swept over the trial plane angle{" "}
                  <Sci>θ</Sci>. The wedge weight drives sliding down the plane while cohesion and friction on it resist;
                  the <em>lowest</em> FS over all planes is the governing value, at the critical plane{" "}
                  <Sci>θ_cr</Sci> = {plot.thetaCritDeg ?? "—"}° with <Sci>FS</Sci> = {fs ?? "—"}.
                </>
              ) : (
                <>
                  The factor of safety of a long slope with a slip plane parallel to the surface, swept over the slope
                  angle <Sci>β</Sci>: <Sci>FS</Sci> = [<Sci>c&apos;</Sci> + (<Sci>γz·cos²β</Sci> − <Sci>u</Sci>)·tanφ&apos;] ÷{" "}
                  <Sci>γz·sinβ·cosβ</Sci>. It falls as the slope steepens, crossing the green{" "}
                  <Sci>FS</Sci> = 1 limit-equilibrium line at the angle the soil can just stand at. The slope as
                  configured sits at <Sci>β</Sci> = {plot.slopeAngleDeg}° with <Sci>FS</Sci> = {fs ?? "—"}.
                </>
              )}
              {critical ? (
                <>
                  {" "}Solving for the critical height gives <Sci>{planar ? "H_c" : "z_c"}</Sci> = {plot.Hc ?? "—"} {plot.lengthUnit ?? "m"} at the
                  target <Sci>FS</Sci> = {plot.targetFs ?? "—"}.
                </>
              ) : null}{" "}
              The curve is the engine&apos;s, sampled degree by degree.
            </>
          ),
          node: (
            <SlopeFsCurve
              method={plot.method}
              slopeAngleDeg={plot.slopeAngleDeg}
              fsVsAngle={plot.fsVsAngle}
              fsVsTheta={plot.fsVsTheta}
              thetaCritDeg={plot.thetaCritDeg}
              operating={plot.operating}
            />
          ),
        },
      ];
    }

    case "horizontal_curve": {
      const modeTitle =
        plot.mode === "superelevation"
          ? "required super-elevation"
          : plot.mode === "safe_speed"
            ? "greatest safe speed"
            : plot.mode === "side_friction"
              ? "side-friction check"
              : "minimum radius";
      const hasRMin = plot.rMin != null && plot.rMin > 0;
      const hasRNc = plot.rNc != null && plot.rNc > 0;
      const built = plot.mode === "safe_speed" || plot.mode === "side_friction";
      return [
        {
          id: "horizontal-curve-design",
          title: `Horizontal curve — super-elevation vs radius (${modeTitle})`,
          caption: (
            <>
              The required super-elevation <Sci>e</Sci> = <Sci>V²/(K·R)</Sci> − <Sci>f_max</Sci> swept against curve
              radius <Sci>R</Sci> at {plot.speed} {plot.speedUnit} — the whole design picture in one curve. The banking
              demand falls as the curve opens out (a flatter curve needs less banking).
              {hasRMin ? (
                <>
                  {" "}Where it meets the <Sci>e_max</Sci> ceiling (dashed) sits the minimum radius{" "}
                  <Sci>R_min</Sci> = {plot.rMin} {plot.lengthUnit}; sharper curves — the shaded band — are infeasible,
                  needing more banking than you may build.
                </>
              ) : (
                <>
                  {" "}The <Sci>e_max</Sci> ceiling (dashed) is the most banking you may build.
                </>
              )}
              {hasRNc ? (
                <>
                  {" "}Where it crosses zero sits <Sci>R_nc</Sci> = {plot.rNc} {plot.lengthUnit}, beyond which a normal
                  crown suffices — side friction alone holds the vehicle.
                </>
              ) : null}{" "}
              The faint dashed line above is the constant <Sci>f_max</Sci> the tyres supply, so the gap up to it is the
              total demand <Sci>e + f</Sci>. The marked point is {built ? "the curve as built" : "the curve as designed"}{" "}
              at <Sci>R</Sci> = {plot.operating.R} {plot.lengthUnit}, <Sci>e</Sci> = {plot.operating.e}. Every ordinate is
              the engine&apos;s — the constant K is 127 (metric) or 15 (US).
            </>
          ),
          node: (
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
          ),
        },
      ];
    }

    case "consolidation": {
      // One-dimensional primary consolidation, Terzaghi. Three shapes, one per
      // question asked: the e–log σ' compression curve (settlement magnitude by
      // the index method), the before/after layer (settlement by mv), and the
      // Terzaghi U–Tv rate curve (time to a degree, degree at a time, or cv).
      if (plot.mode === "settlement") {
        return [
          {
            id: "consolidation-compression",
            title: "Compression curve — void ratio vs effective stress (e–log σ′)",
            caption: (
              <>
                The soil&apos;s compression path on a logarithmic effective-stress axis — the engine&apos;s sampled e–log σ′
                line. Loading drives the effective stress from <Sci>σ′₀</Sci> to <Sci>σ′f</Sci>, and the void ratio falls
                the whole distance between the two marked points; that drop <Sci>Δe</Sci> is the settlement&apos;s entire
                story, since <Sci>S_c = H₀·Δe/(1+e₀)</Sci>.{" "}
                {plot.case && plot.case.startsWith("over") ? (
                  <>
                    The soil is over-consolidated: it follows the flat recompression slope <Sci>C_r</Sci> = {plot.Cr ?? "—"}{" "}
                    up to the preconsolidation pressure <Sci>σ′p</Sci>, then the steeper virgin slope{" "}
                    <Sci>C_c</Sci> = {plot.Cc ?? "—"} beyond it.
                  </>
                ) : (
                  <>
                    The soil is normally consolidated, so it compresses along the single virgin slope{" "}
                    <Sci>C_c</Sci> = {plot.Cc ?? "—"} throughout.
                  </>
                )}{" "}
                The resulting settlement is <Sci>S_c</Sci> = {plot.Sc ?? "—"} {plot.lengthUnit ?? "m"}. Every ordinate and
                marker is the engine&apos;s.
              </>
            ),
            node: (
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
            ),
          },
        ];
      }

      if (plot.mode === "layer") {
        return [
          {
            id: "consolidation-layer",
            title: "Layer settlement — before and after primary consolidation",
            group: "consolidation-layer",
            view: "2d",
            caption: (
              <>
                The clay layer drawn to one scale before and after the load is applied. By the volume-compressibility
                method <Sci>S_c = m_v·Δσ′·H₀</Sci>, the layer thins from <Sci>H₀</Sci> = {plot.H0 ?? "—"}{" "}
                {plot.lengthUnit ?? "m"} by exactly the vertical strain <Sci>ε_v</Sci> = {plot.strain ?? "—"}%, a
                settlement <Sci>S_c</Sci> = {plot.Sc ?? "—"} {plot.lengthUnit ?? "m"}, while the effective stress climbs{" "}
                <Sci>σ′₀</Sci> = {plot.sigma0 ?? "—"} → <Sci>σ′f</Sci> = {plot.sigmaF ?? "—"} {plot.stressUnit ?? "kPa"}{" "}
                under the increment <Sci>Δσ′</Sci> = {plot.deltaSigma ?? "—"} {plot.stressUnit ?? "kPa"}. The settlement
                and strain are the engine&apos;s.
              </>
            ),
            node: (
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
            ),
          },
          {
            // The layer as two blocks, before and after consolidation. The
            // plan is a stated nominal 1 m × 1 m — no plan dims in the
            // payload; the heights are the engine's.
            id: "consolidation-layer-3d",
            title: "Layer settlement — 3D view",
            group: "consolidation-layer",
            view: "3d",
            caption: (
              <>
                The same clay layer in 3D, before and after consolidation — plan 1 m × 1 m (stated nominal;
                the payload carries no plan dims). Heights H₀ = {plot.H0 ?? "—"} {plot.lengthUnit ?? "m"} →{" "}
                H₀ − S_c are the engine&apos;s, as is the settlement S_c = {plot.Sc ?? "—"}{" "}
                {plot.lengthUnit ?? "m"}. Drag to orbit, or use Front / Iso / Top / Side.
              </>
            ),
            node: (
              <Layer3D
                H0={plot.H0}
                Sc={plot.Sc}
                strain={plot.strain}
                sigma0={plot.sigma0}
                sigmaF={plot.sigmaF}
                deltaSigma={plot.deltaSigma}
                stressUnit={plot.stressUnit}
                lengthUnit={plot.lengthUnit}
              />
            ),
          },
        ];
      }

      // time / degree / cv → the U–T_v rate curve
      const op = plot.operating;
      const rateTitle =
        plot.mode === "time"
          ? "Consolidation rate — time to the target degree (U–T_v)"
          : plot.mode === "degree"
            ? "Consolidation rate — degree reached at the elapsed time (U–T_v)"
            : "Oedometer curve fitting — c_v from the fitting point (U–T_v)";
      return [
        {
          id: "consolidation-rate",
          title: rateTitle,
          caption: (
            <>
              Terzaghi&apos;s dimensionless settlement-rate curve: the average degree of consolidation <Sci>U</Sci> rises
              with the time factor <Sci>T_v = c_v·t/H_dr²</Sci> and flattens toward the <Sci>U = 100%</Sci> ceiling
              (primary consolidation complete). The whole curve is the engine&apos;s two-part relation
              (<Sci>T_v = (π/4)U²</Sci> to U = 60%, logarithmic above).
              {plot.mode === "cv" ? (
                <>
                  {" "}The marked fitting point is <Sci>U</Sci> = {op?.U ?? "—"}% at{" "}
                  <Sci>T_v</Sci> = {op?.Tv ?? "—"}, the standard nodal value that turns the oedometer time{" "}
                  <Sci>t</Sci> = {op?.t ?? "—"} min into <Sci>c_v</Sci> = {plot.cv ?? "—"} m²/yr.
                </>
              ) : (
                <>
                  {" "}The operating point sits at <Sci>U</Sci> = {op?.U ?? "—"}% and{" "}
                  <Sci>T_v</Sci> = {op?.Tv ?? "—"}, reached at <Sci>t</Sci> = {op?.t ?? "—"} yr with a drainage path{" "}
                  <Sci>H_dr</Sci> = {plot.Hdr ?? "—"} {plot.lengthUnit ?? "m"} (<Sci>c_v</Sci> = {plot.cv ?? "—"} m²/yr).
                </>
              )}
            </>
          ),
          node: (
            <ConsolidationRateCurve
              mode={plot.mode}
              rate={plot.rate}
              operating={plot.operating}
              Hdr={plot.Hdr}
              cv={plot.cv}
              fitU={plot.fitU}
              lengthUnit={plot.lengthUnit}
            />
          ),
        },
      ];
    }

    case "pipe_flow": {
      // Pressurised full-bore pipe. Darcy–Weisbach → the Moody chart (Darcy
      // friction factor vs Reynolds number, log–log); Hazen–Williams → the
      // system curve (head loss vs discharge). The operating point is the engine's.
      const op = plot.operating;
      if (plot.mode === "moody") {
        return [
          {
            id: "pipe-flow-moody",
            title: "Moody chart — Darcy friction factor vs Reynolds number (f–Re)",
            caption: (
              <>
                The Darcy friction factor on log–log axes for this one pipe — the engine&apos;s laminar line{" "}
                <Sci>f = 64/Re</Sci> and the turbulent Colebrook–White curve for a relative roughness{" "}
                <Sci>ε/D</Sci> = {plot.relRough ?? "—"}. The operating point sits at <Sci>Re</Sci> ={" "}
                {op?.Re ?? "—"} and <Sci>f</Sci> = {op?.f ?? "—"} ({plot.regime}); the shaded band{" "}
                <Sci>Re = 2300–4000</Sci> between the two curves is the transitional range, where the factor
                is uncertain. Every ordinate is the engine&apos;s.
              </>
            ),
            node: (
              <PipeFlowMoodyChart
                laminar={plot.laminar}
                turbulent={plot.turbulent}
                operating={plot.operating}
                relRough={plot.relRough}
                regime={plot.regime}
              />
            ),
          },
        ];
      }
      // system (Hazen–Williams) → head loss vs discharge
      return [
        {
          id: "pipe-flow-system",
          title: "Pipe system curve — head loss vs discharge (h–Q)",
          caption: (
            <>
              The head this pipe loses as the discharge varies — the engine&apos;s Hazen–Williams system curve{" "}
              <Sci>h ∝ Q^1.852</Sci>. Head loss climbs steeply with flow; the operating point is marked at{" "}
              <Sci>Q</Sci> = {op?.Q ?? "—"} m³/s and <Sci>h</Sci> = {op?.hf ?? "—"} {plot.lengthUnit ?? "m"}{" "}
              ({plot.regime}). Every ordinate is the engine&apos;s.
            </>
          ),
          node: (
            <PipeFlowSystemChart
              curve={plot.curve}
              operating={plot.operating}
              regime={plot.regime}
              lengthUnit={plot.lengthUnit}
            />
          ),
        },
      ];
    }

    case "sedimentation": {
      // Discrete (Type I) settling. One log–log figure: terminal settling velocity
      // vs particle diameter, the Stokes d² slope bending toward the Newton √d slope,
      // with the operating particle marked. In a basin solve it also carries the
      // overflow-rate cut-off v_o and the smallest fully-removed diameter d*. Every
      // ordinate, marker and cut-off is the engine's.
      const op = plot.operating;
      const basin = plot.mode === "basin";
      return [
        {
          id: "sedimentation-curve",
          title: "Settling velocity vs particle diameter (v_s–d, log–log)",
          caption: (
            <>
              The terminal settling velocity against particle diameter on log–log axes — the engine&apos;s
              settling curve, following the Stokes <Sci>d²</Sci> law at small sizes and bending through the
              transitional band toward the Newton <Sci>√d</Sci> slope. The operating particle sits at{" "}
              <Sci>d</Sci> = {op?.d ?? "—"} {plot.lengthUnit} and <Sci>v_s</Sci> = {op?.vs ?? "—"}{" "}
              {plot.velocityUnit} ({op?.regime ?? "—"}).
              {basin && plot.vo != null ? (
                <>
                  {" "}The dashed cut-off is the surface overflow rate <Sci>v_o</Sci> = {plot.vo} m/d; particles at
                  or right of the critical diameter <Sci>d*</Sci> = {plot.dCrit ?? "—"} {plot.lengthUnit} (with{" "}
                  <Sci>v_s ≥ v_o</Sci>) are completely removed.
                </>
              ) : null}{" "}
              Every ordinate is the engine&apos;s.
            </>
          ),
          node: (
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
          ),
        },
      ];
    }

    case "level_profile": {
      // Differential levelling. One figure: the reduced-level profile along the run,
      // reduced level against chainage (or station order when no distances are given),
      // every station marked by the column it fills — datum, change point, intermediate
      // sight, closing foresight — and, on a closed run, the adjusted profile dashed
      // onto the known benchmark. Every ordinate is the engine's.
      const first = plot.points[0];
      const last = plot.points[plot.points.length - 1];
      return [
        {
          id: "level-profile",
          title: "Reduced-level profile along the run",
          caption: (
            <>
              The reduced level at every staff station, plotted against{" "}
              {plot.xUnit ? "chainage" : "station order"} — the engine&apos;s reduced levels, rising and falling
              from the datum <Sci>RL</Sci> = {first?.rl ?? "—"} {plot.unit} at {first?.label ?? "—"} to{" "}
              {last?.rl ?? "—"} {plot.unit} at {last?.label ?? "—"}. Squares mark the datum, diamonds the change
              points, open circles the intermediate sights and the filled circle the closing foresight.
              {plot.adjusted && plot.closingRl != null ? (
                <>
                  {" "}The dashed line is the profile after the misclosure is distributed onto the known closing
                  benchmark <Sci>RL</Sci> = {plot.closingRl} {plot.unit}.
                </>
              ) : null}{" "}
              Every ordinate is the engine&apos;s.
            </>
          ),
          node: (
            <LevelProfileChart
              points={plot.points}
              unit={plot.unit}
              xLabel={plot.xLabel}
              xUnit={plot.xUnit}
              datumRl={plot.datumRl}
              closingRl={plot.closingRl}
              adjusted={plot.adjusted}
            />
          ),
        },
      ];
    }

    case "truss_diagram": {
      // Planar pin-jointed truss. Two figures: the 2D truss to scale, then the
      // same truss in 3D — each member carries axial force only, so the 3D
      // view's axial colour mode is the meaningful one (Task 3: 2D + 3D
      // everywhere a member diagram exists). See plot-to-frame.ts.
      const trussFrame = trussPlotToFramePlot(plot);
      const zero = plot.members.filter((m) => m.state === "zero");
      const tens = plot.members.filter((m) => m.state === "tension");
      const comp = plot.members.filter((m) => m.state === "compression");
      const strongest = (arr: typeof plot.members) =>
        arr.reduce<(typeof arr)[number] | null>(
          (best, m) => (best == null || Math.abs(m.force) > Math.abs(best.force) ? m : best),
          null,
        );
      const maxT = strongest(tens);
      const maxC = strongest(comp);
      return [
        {
          id: "truss-diagram",
          title: "Truss — geometry, member forces & reactions",
          wide: true,
          group: "truss",
          view: "2d",
          caption: (
            <>
              The truss drawn to scale (x right, y up). Each member is colour-coded — {" "}
              <span style={{ color: "var(--danger)" }}>tension</span> (a member pulled apart),{" "}
              <span style={{ color: "var(--primary)" }}>compression</span> (pushed together) and{" "}
              <span style={{ color: "var(--text-faint)" }}>zero-force</span> — and its width grows with the
              magnitude of the axial force, so the load path stands out. {tens.length} member
              {tens.length === 1 ? "" : "s"} in tension, {comp.length} in compression
              {zero.length ? `, ${zero.length} zero-force (${zero.map((m) => `${m.start}${m.end}`).join(", ")})` : ""}.
              {maxT ? (
                <>
                  {" "}The largest tension is <Sci>{`${maxT.start}${maxT.end}`}</Sci> = {maxT.force} {plot.forceUnit}.
                </>
              ) : null}
              {maxC ? (
                <>
                  {" "}The largest compression is <Sci>{`${maxC.start}${maxC.end}`}</Sci> = {maxC.force} {plot.forceUnit}.
                </>
              ) : null}{" "}
              Amber arrows are the applied joint loads, green arrows the solved support reactions;
              {plot.section
                ? ` the dashed line is the method-of-sections cut through ${plot.section.cut
                    .map(([a, b]) => `${a}${b}`)
                    .join(", ")}.`
                : " every value is the engine's."}
            </>
          ),
          node: (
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
          ),
        },
        ...(trussFrame
          ? [
              {
                id: "truss-3d",
                title: "Truss — 3D view",
                wide: true,
                group: "truss",
                view: "3d" as const,
                caption: (
                  <>
                    The same truss in 3D: drag to orbit, or use Front / Iso / Top / Side. Colour by
                    axial force — red tension, blue compression — the same member forces as the 2D
                    diagram above. Moment, shear and deflection read zero: a pin-jointed truss carries
                    axial force only. Every value is the engine&apos;s; the view computes nothing.
                  </>
                ),
                node: <Frame3DView plot={trussFrame} />,
              },
            ]
          : []),
      ];
    }

    case "frame_diagram": {
      // Planar rigid-jointed frame. Five figures: the frame elevation (geometry,
      // supports, applied loads, solved reactions), the bending-moment diagram
      // (plotted on the tension side, sagging +ve), the shear-force diagram, the
      // deflection diagram (exaggerated) and the interactive 3D view. All
      // ordinates come from the engine.
      const memberNames = plot.members.map((m) => `${m.start}–${m.end}`).join(", ");
      return [
        {
          id: "frame-elevation",
          title: "Frame — geometry, loads & reactions",
          wide: true,
          group: "frame",
          view: "2d",
          variantLabel: "Elevation",
          caption: (
            <>
              The frame drawn to scale (x right, y up). {plot.joints.length} joints,{" "}
              {plot.members.length} member{plot.members.length === 1 ? "" : "s"} ({memberNames}).{" "}
              Amber arrows are the applied loads, green arrows the solved support reactions. Every
              value is the engine's.
            </>
          ),
          node: <FrameDiagram plot={plot} variant="elevation" />,
        },
        {
          id: "frame-moment",
          title: "Bending moment diagram",
          wide: true,
          group: "frame",
          view: "2d",
          variantLabel: "Moment",
          caption: (
            <>
              Bending moment ({plot.forceUnit}·m), plotted on the tension side — sagging is +ve, so
              a beam sags below its member and a hogging joint reads above it. The largest moment
              by magnitude is <Sci>{`M_max`}</Sci> = {plot.maxMoment} {plot.forceUnit}·m.
            </>
          ),
          node: <FrameDiagram plot={plot} variant="moment" />,
        },
        {
          id: "frame-shear",
          title: "Shear force diagram",
          wide: true,
          group: "frame",
          view: "2d",
          variantLabel: "Shear",
          caption: (
            <>
              Shear force ({plot.forceUnit}). The largest shear by magnitude is{" "}
              <Sci>{`V_max`}</Sci> = {plot.maxShear} {plot.forceUnit}.
            </>
          ),
          node: <FrameDiagram plot={plot} variant="shear" />,
        },
        {
          id: "frame-deflection",
          title: "Deflection diagram",
          wide: true,
          group: "frame",
          view: "2d",
          variantLabel: "Deflection",
          caption: (
            <>
              Deflection (mm, exaggerated to be visible; +ve upward). The largest deflection by
              magnitude is <Sci>{`δ_max`}</Sci> = {plot.maxDeflection} mm.
            </>
          ),
          node: <FrameDiagram plot={plot} variant="deflection" />,
        },
        {
          id: "frame-3d",
          title: "Frame — 3D view",
          wide: true,
          group: "frame",
          view: "3d",
          caption: (
            <>
              The same solved frame in 3D: drag to orbit, or use the Front / Iso / Top / Side
              buttons. Colour the members by bending moment, shear, axial force or deflection
              (red highest, blue lowest); in the moment and shear modes the same diagram is
              overlaid on each member as in the 2D figures, with the peak value labelled.
              Click a member to isolate it. Every value is the engine's — the view computes nothing.
            </>
          ),
          node: <Frame3DView plot={plot} />,
        },
      ];
    }
  }
}
