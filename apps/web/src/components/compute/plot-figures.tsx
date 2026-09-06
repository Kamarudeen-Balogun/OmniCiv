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
  node: ReactNode;
};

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

    case "beam_diagram":
      return [
        {
          id: "beam-diagram",
          title: "Loading, shear-force & bending-moment diagrams",
          wide: true,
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
      ];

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
          caption: (
            <>
              The neutral axis sits at depth x; concrete above it carries a rectangular stress block
              {plot.code === "ACI" ? " 0.85·" : " η·"}<Sci>f_cd</Sci> over depth {plot.code === "ACI" ? "β₁c" : "λx"}. Its resultant <Sci>F_c</Sci>{" "}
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
      ];

    case "shear_truss":
      return [
        {
          id: "shear-truss",
          title: "Shear model — strut-and-tie truss",
          caption: (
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
      ];

    case "channel_section":
      return [
        {
          id: "channel-section",
          title: "Channel section & hydraulic properties",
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
          title: "Traverse plan — raw vs Bowditch-adjusted",
          caption: (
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
              shape={plot.shape}
              diameter={plot.diameter}
            />
          ),
        },
      ];

    case "rc_interaction":
      return [
        {
          id: "rc-interaction",
          title: "Axial–moment (N–M) interaction diagram",
          caption: (
            <>
              The strength envelope of this {plot.shape} section under the {plot.code === "ACI" ? "ACI 318" : "EC2"} code:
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
      ];
  }
}
