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
import { ShearStirrups } from "./ShearStirrups";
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
import { ShearStirrups3D } from "./ShearStirrups3D";
import { RcColumn3D } from "./RcColumn3D";
import { ChannelSection3D } from "./ChannelSection3D";
import { Wall3D } from "./Wall3D";
import { Slope3D } from "./Slope3D";
import { Layer3D } from "./Layer3D";
import { FootingSection } from "./FootingSection";
import { FootingPlan } from "./FootingPlan";
import { FootingPlan3D } from "./FootingPlan3D";
import { Footing3D } from "./Footing3D";
import { StripFootingSection } from "./StripFootingSection";
import { StripFooting3D } from "./StripFooting3D";
import { RaftPlan } from "./RaftPlan";
import { RaftPlan3D } from "./RaftPlan3D";
import { CombinedFootingPlan } from "./CombinedFootingPlan";
import { CombinedFooting3D } from "./CombinedFooting3D";
import { SlabSection } from "./SlabSection";
import { SlabTwoWayPlan } from "./SlabTwoWayPlan";
import { SlabDdmPlan } from "./SlabDdmPlan";
import { SlabBlock3D } from "./SlabBlock3D";
import { BbsSchedule } from "./BbsSchedule";
import { AxialBarDiagram } from "./AxialBarDiagram";
import { AxialBar3D } from "./AxialBar3D";
import { StressProfileDiagram } from "./StressProfileDiagram";
import { StressProfile3D } from "./StressProfile3D";
import { TensionBarDiagram } from "./TensionBarDiagram";
import { TensionBar3D } from "./TensionBar3D";
import { SteelColumnDiagram } from "./SteelColumnDiagram";
import { SteelColumn3D } from "./SteelColumn3D";
import { BoltedConnectionDiagram } from "./BoltedConnectionDiagram";
import { BoltedConnection3D } from "./BoltedConnection3D";
import { WindLoadDiagram } from "./WindLoadDiagram";
import { WindLoad3D } from "./WindLoad3D";
import { SeismicLoadDiagram } from "./SeismicLoadDiagram";
import { SeismicLoad3D } from "./SeismicLoad3D";
import { LoadCombinationsChart } from "./LoadCombinationsChart";
import { PermeabilityDiagram } from "./PermeabilityDiagram";
import { Permeability3D } from "./Permeability3D";
import { CbrCurve } from "./CbrCurve";
import { SettlementProfile } from "./SettlementProfile";
import { SettlementBars } from "./SettlementBars";
import { Settlement3D } from "./Settlement3D";
import { PhaseDiagram } from "./PhaseDiagram";
import { PhaseDiagram3D } from "./PhaseDiagram3D";
import { SptChainChart, CptConeDiagram, SbtChart } from "./SptCptCharts";
import { PileCapacityDiagram } from "./PileCapacityDiagram";
import { PileCapacity3D } from "./PileCapacity3D";
import { PileResistanceChart } from "./PileResistanceChart";
import { PileGroupPlan } from "./PileGroupPlan";
import { PileGroup3D } from "./PileGroup3D";
import { PileGroupBars } from "./PileGroupBars";
import { beamPlotToFramePlot, trussPlotToFramePlot } from "@/lib/compute/plot-to-frame";
import { HydrostaticDiagram } from "./HydrostaticDiagram";
import { Hydrostatic3D } from "./Hydrostatic3D";
import { VenturiDiagram } from "./VenturiDiagram";
import { Venturi3D } from "./Venturi3D";
import { RationalProfile } from "./RationalProfile";
import { PumpDiagram } from "./PumpDiagram";
import { PumpHeadBars } from "./PumpHeadBars";
import { Pump3D } from "./Pump3D";
import { HydrographChart } from "./HydrographChart";
import { FloodFrequencyChart } from "./FloodFrequencyChart";
import { InfiltrationBalance } from "./InfiltrationBalance";
import { WaterDemandBars, WaterDemandStorage } from "./WaterDemandCharts";
import { FilterBedsPlan } from "./FilterBedsPlan";
import { FilterBeds3D } from "./FilterBeds3D";
import { DisinfectionCtChart, DisinfectionDoseBars } from "./DisinfectionCharts";
import { SightDistanceDiagram, SightDistance3D } from "./SightDistanceCharts";
import { TrafficFunnel, TrafficGrowthChart } from "./TrafficWaterfallCharts";
import { PavementLayersDiagram, PavementLayers3D } from "./PavementLayersCharts";
import { RigidSlabDiagram, RigidStressBars, RigidSlab3D } from "./RigidSlabCharts";
import { HighwayPlan, Highway3D } from "./HighwayCharts";
import { SignalCycleChart, SignalDelayBars } from "./SignalTimingChart";
import { MixStacks, MixProportions3D } from "./MixProportionsCharts";
import { SlumpDiagram, Slump3D } from "./SlumpCharts";
import { TensileCouponDiagram, TensileStressStrainChart, TensileCoupon3D } from "./TensileCharts";
import { FlexuralPrismDiagram, FlexuralSpecimenBars, FlexuralPrism3D } from "./FlexuralCharts";
import { EarthworkSegmentBars, EarthworkTotalsBars } from "./EarthworkCharts";
import { LinearSystemGraph } from "./LinearSystemChart";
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

    case "axial_bar": {
      return [
        {
          id: "axial-bar",
          title: "Bar in tension / compression",
          group: "axial-bar",
          view: "2d",
          caption: (
            <>
              The load P pulls (or pushes) at both ends; the stress is uniform along the bar — the
              same value at every cross-section. The dashed outline is the deformed end, drawn
              exaggerated: δ is millimetres against a bar of metres. No section is drawn here — the
              run supplies only the area A, not a shape.
            </>
          ),
          node: (
            <AxialBarDiagram
              P={plot.P}
              A={plot.A}
              E={plot.E}
              L={plot.L}
              sigma={plot.sigma}
              epsilon={plot.epsilon}
              delta={plot.delta}
              tension={plot.tension}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
              stressUnit={plot.stressUnit}
            />
          ),
        },
        {
          id: "axial-bar-3d",
          title: "Bar — 3D view",
          group: "axial-bar",
          view: "3d",
          caption: (
            <>
              The same bar in 3D as a square prism of side √A — the section shape is schematic,
              since the run supplies only the area A, not a shape. Length L is the run&apos;s own.
              Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <AxialBar3D
              P={plot.P}
              A={plot.A}
              L={plot.L}
              sigma={plot.sigma}
              delta={plot.delta}
              sideMm={plot.sideMm}
              tension={plot.tension}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
              stressUnit={plot.stressUnit}
            />
          ),
        },
      ];
    }

    case "stress_profile": {
      return [
        {
          id: "stress-profile",
          title:
            plot.distribution === "linear"
              ? "Bending stress across the depth"
              : plot.distribution === "parabolic"
                ? "Shear stress across the depth"
                : "Torsional shear across the radius",
          group: "stress-profile",
          view: "2d",
          caption: (
            <>
              {plot.distribution === "linear" ? (
                <>
                  The stress varies linearly with depth — compression at the top, zero at the neutral
                  axis, tension at the bottom for a sagging moment — read straight off the engine&apos;s
                  sampled profile, not fitted here.
                </>
              ) : plot.distribution === "parabolic" ? (
                <>
                  The shear stress is parabolic — zero at both faces, maximum at the neutral axis —
                  read straight off the engine&apos;s sampled profile, not fitted here.
                </>
              ) : (
                <>
                  The shear stress grows linearly with radius — zero at the centre, maximum at the
                  surface — read straight off the engine&apos;s sampled profile, not fitted here. The
                  twist angle φ is a callout, not a drawn rotation: the elastic twist is far too small
                  to see at the shaft&apos;s scale.
                </>
              )}{" "}
              The stress axis is a display scale (the maximum maps to ~0.75× the section depth); the
              numbers on it are the engine&apos;s.
            </>
          ),
          node: (
            <StressProfileDiagram
              distribution={plot.distribution}
              shape={plot.shape}
              b={plot.b}
              d={plot.d}
              moment={plot.moment}
              sigmaMax={plot.sigmaMax}
              V={plot.V}
              tauAvg={plot.tauAvg}
              tauMax={plot.tauMax}
              T={plot.T}
              L={plot.L}
              phiDeg={plot.phiDeg}
              profile={plot.profile}
              lengthUnit={plot.lengthUnit}
              stressUnit={plot.stressUnit}
              momentUnit={plot.momentUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
        {
          id: "stress-profile-3d",
          title: "Stress distribution — 3D view",
          group: "stress-profile",
          view: "3d",
          caption: (
            <>
              {plot.distribution === "radial" ? (
                <>
                  The shaft with a cone on its end face — the cone&apos;s slope is the τ(r) gradient,
                  zero at the centre and τ_max at the surface; its height is a display scale (0.75×
                  the shaft radius), not a result.
                </>
              ) : (
                <>
                  The same profile as a solid, extruded along the section width; the thin plate at
                  the zero plane is the section itself. The stress axis is a display scale (the
                  maximum maps to 0.75× the depth).
                </>
              )}{" "}
              Drag to orbit, or use Front / Iso / Top / Side. Every value is the engine&apos;s; the
              view computes nothing.
            </>
          ),
          node: (
            <StressProfile3D
              distribution={plot.distribution}
              shape={plot.shape}
              b={plot.b}
              d={plot.d}
              moment={plot.moment}
              sigmaMax={plot.sigmaMax}
              V={plot.V}
              tauAvg={plot.tauAvg}
              tauMax={plot.tauMax}
              T={plot.T}
              L={plot.L}
              phiDeg={plot.phiDeg}
              profile={plot.profile}
              lengthUnit={plot.lengthUnit}
              stressUnit={plot.stressUnit}
              momentUnit={plot.momentUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
      ];
    }

    case "tension_bar": {
      return [
        {
          id: "tension-bar",
          title: "Bar in tension — plan",
          group: "tension-bar",
          view: "2d",
          caption: (
            <>
              The bar pulled at both ends, with its line of holes across the width at the critical
              cross-section (dashed). The bar length is a nominal 3× its width — bar length is not
              an input — and the holes are evenly spaced across the width (hole spacing is not an
              input either). A_net and N_t,Rd are the run&apos;s own.
            </>
          ),
          node: (
            <TensionBarDiagram
              b={plot.b}
              t={plot.t}
              nHoles={plot.nHoles}
              d0={plot.d0}
              A={plot.A}
              ANet={plot.ANet}
              ntRd={plot.ntRd}
              governing={plot.governing}
              lengthMm={plot.lengthMm}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
        {
          id: "tension-bar-3d",
          title: "Bar in tension — 3D view",
          group: "tension-bar",
          view: "3d",
          caption: (
            <>
              The same bar in 3D at the nominal length of 3× its width, with the holes through the
              thickness at the critical cross-section. Bar length and hole spacing are display
              choices, not inputs — stated here, not hidden. Drag to orbit, or use Front / Iso /
              Top / Side.
            </>
          ),
          node: (
            <TensionBar3D
              b={plot.b}
              t={plot.t}
              nHoles={plot.nHoles}
              d0={plot.d0}
              ANet={plot.ANet}
              ntRd={plot.ntRd}
              governing={plot.governing}
              lengthMm={plot.lengthMm}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
      ];
    }

    case "steel_column": {
      return [
        {
          id: "steel-column",
          title: "Column elevation — buckling check",
          group: "steel-column",
          view: "2d",
          caption: (
            <>
              The column at its governing effective length, with the applied load against the
              compression resistance P_c. Both slendernesses are shown; the governing axis is the
              one with the lower p_c. The dashed curve is a sketch of the buckled shape about the
              governing axis, not a computed deflection — the module computes no deflected shape.
            </>
          ),
          node: (
            <SteelColumnDiagram
              heightMm={plot.heightMm}
              lEx={plot.lEx}
              lEy={plot.lEy}
              lambdaX={plot.lambdaX}
              lambdaY={plot.lambdaY}
              governingAxis={plot.governingAxis}
              pC={plot.pC}
              axialLoad={plot.axialLoad}
              utilisation={plot.utilisation}
              bf={plot.bf}
              D={plot.D}
              tf={plot.tf}
              tw={plot.tw}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
        {
          id: "steel-column-3d",
          title: "Column — 3D view",
          group: "steel-column",
          view: "3d",
          caption: (
            <>
              The same column in 3D
              {plot.bf != null && plot.D != null ? (
                <> as an I-section, {plot.bf} × {plot.D} mm from the flange/web dims </>
              ) : (
                <> as a nominal 200 mm square prism — no flange or web dimensions were supplied, so the section outline is a display aid, not a result </>
              )}
              at the governing effective length. Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <SteelColumn3D
              heightMm={plot.heightMm}
              lambdaX={plot.lambdaX}
              lambdaY={plot.lambdaY}
              governingAxis={plot.governingAxis}
              pC={plot.pC}
              axialLoad={plot.axialLoad}
              utilisation={plot.utilisation}
              bf={plot.bf}
              D={plot.D}
              tf={plot.tf}
              tw={plot.tw}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
      ];
    }

    case "bolted_connection": {
      return [
        {
          id: "bolted-connection",
          title: "Plate in plan — bolt group",
          group: "bolted-connection",
          view: "2d",
          caption: (
            <>
              The plate with its bolt group: two lines of two bolts, two across the width at gauge
              p2 and rows at pitch p1 — the module&apos;s own layout. The hole circles are drawn at
              d₀ with the bolt shank at d inside them; end distance, edge distance and pitch are
              dimensioned. Shear and bearing per bolt are the run&apos;s own.
            </>
          ),
          node: (
            <BoltedConnectionDiagram
              nBolts={plot.nBolts}
              rows={plot.rows}
              d={plot.d}
              d0={plot.d0}
              t={plot.t}
              b={plot.b}
              e1={plot.e1}
              e2={plot.e2}
              p1={plot.p1}
              p2={plot.p2}
              lengthMm={plot.lengthMm}
              fVRd={plot.fVRd}
              fBRd={plot.fBRd}
              fRd={plot.fRd}
              governing={plot.governing}
              memberResistance={plot.memberResistance}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
        {
          id: "bolted-connection-3d",
          title: "Bolted connection — 3D view",
          group: "bolted-connection",
          view: "3d",
          caption: (
            <>
              The same plate in 3D with the bolts through it, protruding slightly each side so they
              read as bolts. Drag to orbit, or use Front / Iso / Top / Side. Every dimension is the
              engine&apos;s; the view computes nothing.
            </>
          ),
          node: (
            <BoltedConnection3D
              rows={plot.rows}
              d={plot.d}
              t={plot.t}
              b={plot.b}
              e1={plot.e1}
              e2={plot.e2}
              p1={plot.p1}
              lengthMm={plot.lengthMm}
              fRd={plot.fRd}
              governing={plot.governing}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
      ];
    }

    case "wind_load": {
      return [
        {
          id: "wind-load",
          title: "Loaded face — windward push & leeward suction",
          group: "wind-load",
          view: "2d",
          caption: (
            <>
              The B×H face with the uniform net windward pressure pushing on it and the net leeward
              suction pulling away, and the total force F_w as the resultant. The reference pressure
              is evaluated at the roof height and applied uniformly over the whole face — the
              module&apos;s own assumption, so no pressure varies with height here.
            </>
          ),
          node: (
            <WindLoadDiagram
              B={plot.B}
              H={plot.H}
              pWindward={plot.pWindward}
              pLeeward={plot.pLeeward}
              fWind={plot.fWind}
              fExternal={plot.fExternal}
              code={plot.code}
              lengthUnit={plot.lengthUnit}
              pressureUnit={plot.pressureUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
        {
          id: "wind-load-3d",
          title: "Building — 3D view",
          group: "wind-load",
          view: "3d",
          caption: (
            <>
              The same building in 3D — the block is {plot.depth} {plot.lengthUnit} deep
              {plot.code === "EC1" ? (
                <> (H/(h/d), an input of the run)</>
              ) : (
                <> (nominal, equal to the face width B — ASCE 7 takes no depth input)</>
              )}
              . Drag to orbit, or use Front / Iso / Top / Side. Every value is the engine&apos;s.
            </>
          ),
          node: (
            <WindLoad3D
              B={plot.B}
              H={plot.H}
              depth={plot.depth}
              pWindward={plot.pWindward}
              pLeeward={plot.pLeeward}
              fWind={plot.fWind}
              code={plot.code}
              lengthUnit={plot.lengthUnit}
              pressureUnit={plot.pressureUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
      ];
    }

    case "seismic_load": {
      return [
        {
          id: "seismic-load",
          title: "Building elevation — storey forces & base shear",
          group: "seismic-load",
          view: "2d",
          caption: (
            <>
              The building at height H with the storey lateral forces at their heights — arrow
              length in proportion to the force — and the base shear V as the resultant at the
              ground. The storey forces sum to V. The elevation width is nominal: no plan width is
              an input.
              {plot.storeys == null ? <> No storey distribution was supplied, so only the base shear is drawn.</> : null}
            </>
          ),
          node: (
            <SeismicLoadDiagram
              H={plot.H}
              V={plot.V}
              T={plot.T}
              code={plot.code}
              storeys={plot.storeys}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
        {
          id: "seismic-load-3d",
          title: "Building — 3D view",
          group: "seismic-load",
          view: "3d",
          caption: (
            <>
              The same building in 3D on a nominal square footprint of side H/2 — no plan width is
              an input, so the footprint is a display choice, not a result. Drag to orbit, or use
              Front / Iso / Top / Side. Every force is the engine&apos;s.
            </>
          ),
          node: (
            <SeismicLoad3D
              H={plot.H}
              V={plot.V}
              T={plot.T}
              code={plot.code}
              storeys={plot.storeys}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
      ];
    }

    case "load_combinations": {
      // 2D-only by design: the combinations have no geometry, so there is
      // no 3D view to fake — a chart is the honest diagram.
      return [
        {
          id: "load-combinations",
          title: "Combination values by limit state",
          caption: (
            <>
              One bar per combination, grouped by limit state in code order; the filled bar of each
              group is the governing (largest) value. Negative values — uplift cases — draw left of
              the zero line. A chart, not geometry: this method has no 3D view.
            </>
          ),
          node: (
            <LoadCombinationsChart
              code={plot.code}
              effectLabel={plot.effectLabel}
              effectUnit={plot.effectUnit}
              groups={plot.groups}
            />
          ),
        },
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

    case "shear_stirrups":
      return [
        {
          id: "shear-stirrups",
          // BS 8110 has no strut-and-tie truss (no θ, no z): the diagram
          // is the stirrup arrangement — vertical links at spacing s
          // over the effective depth d, the concrete carrying v_c
          // (Table 3.8) and the links V_s. The spacing is the engine's:
          // the input spacing in capacity mode, or a display spacing in
          // design mode (2-leg H10 links at s = 157 / (A_sw/s) — the
          // design solves only A_sw/s, so the caption says the link size
          // is a display choice, and flags a spacing over the 0.75d
          // maximum instead of silently drawing it).
          title: "Shear model — stirrup arrangement (BS 8110)",
          group: "shear-stirrups",
          view: "2d",
          caption: (
            <>
              Shear is carried by the concrete and the vertical links over the effective depth d: the
              concrete alone resists the design shear stress <Sci>v_c</Sci> = {plot.vc != null ? plot.vc.toFixed(4) : "—"} N/mm² (Table 3.8), giving <Sci>V_c</Sci> = {plot.Vc != null ? plot.Vc.toFixed(2) : "—"} {plot.forceUnit}, and the links supply <Sci>V_s</Sci> = {plot.Vs != null ? plot.Vs.toFixed(2) : "—"} {plot.forceUnit}, so <Sci>V_Rd</Sci> = {plot.VRd != null ? plot.VRd.toFixed(2) : "—"} {plot.forceUnit}
              {plot.VRdMax != null ? <> (capped at <Sci>V_Rd,max</Sci> = {plot.VRdMax.toFixed(2)} {plot.forceUnit})</> : null}. The links are drawn at s = {plot.s != null ? plot.s.toFixed(0) : "—"} {plot.lengthUnit}
              {plot.sSource === "input" ? <> — the spacing supplied for this check</> : <> for 2-leg H10 links (A_sw = {plot.asw != null ? plot.asw.toFixed(0) : "?"} mm²) — a display choice; any link size giving A_sw/s = {plot.aswS != null ? plot.aswS.toFixed(4) : "—"} mm²/mm satisfies the design</>}
              {plot.sExceedsMax ? <> — that spacing exceeds the 0.75d = {plot.sMax.toFixed(0)} {plot.lengthUnit} maximum for this link size; use a larger link area or closer spacing</> : null}. There is no strut angle in this model. A representative length; the payload carries no beam length.
            </>
          ),
          node: (
            <ShearStirrups
              code={plot.code}
              shape={plot.shape}
              bw={plot.bw}
              d={plot.d}
              VRd={plot.VRd}
              VEd={plot.VEd}
              aswS={plot.aswS}
              vc={plot.vc}
              Vc={plot.Vc}
              Vs={plot.Vs}
              VRdMax={plot.VRdMax}
              s={plot.s}
              sSource={plot.sSource}
              asw={plot.asw}
              sMax={plot.sMax}
              sExceedsMax={plot.sExceedsMax}
              mode={plot.mode}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
        {
          // The same stirrup cage in 3D: chords d apart, closed link
          // frames at the true spacing s along a representative
          // 4-spacing length — the spacing is to scale in 3D, the
          // length is representative (the payload carries no beam
          // length). No struts under BS 8110.
          id: "shear-stirrups-3d",
          title: "Shear model — stirrups, 3D view",
          group: "shear-stirrups",
          view: "3d",
          caption: (
            <>
              The same stirrup arrangement in 3D — top compression chord and bottom tension chord d = {plot.d.toFixed(0)} {plot.lengthUnit} apart, closed links at s = {plot.s != null ? plot.s.toFixed(0) : "—"} {plot.lengthUnit}
              {plot.sSource === "input" ? <> (as supplied)</> : <> (display: 2-leg H10 links)</>} along a representative 4-spacing length; drag to orbit, or use Front / Iso / Top / Side. No strut angle under BS 8110.
            </>
          ),
          node: (
            <ShearStirrups3D
              code={plot.code}
              shape={plot.shape}
              bw={plot.bw}
              d={plot.d}
              VRd={plot.VRd}
              VEd={plot.VEd}
              aswS={plot.aswS}
              vc={plot.vc}
              Vc={plot.Vc}
              Vs={plot.Vs}
              VRdMax={plot.VRdMax}
              s={plot.s}
              sSource={plot.sSource}
              asw={plot.asw}
              sMax={plot.sMax}
              sExceedsMax={plot.sExceedsMax}
              mode={plot.mode}
              lengthUnit={plot.lengthUnit}
              forceUnit={plot.forceUnit}
              // Same frame as the truss 3D so the two shear views sit
              // the same size.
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

    case "strip_footing": {
      const codeLabel = plot.code === "BS8110" ? "BS 8110" : plot.code === "ACI" ? "ACI 318" : "EC2";
      return [
        {
          id: "strip-footing-section",
          title: "Strip footing — cross-section of the 1 m run",
          group: "strip-footing",
          view: "2d",
          caption: (
            <>
              Cross-section of the {plot.B} {plot.unit} strip under the {plot.t} {plot.unit} wall
              ({codeLabel}
              {plot.code === "BS8110" ? " §3.11" : plot.code === "ACI" ? " Ch. 13" : " §6"}), per 1 m
              run. The cantilever past the wall face is l_c = {plot.cantilever} {plot.unit} each
              side; the moment <Sci>M</Sci> = {plot.mFace} kN·m/m is taken at the wall face and the
              required steel <Sci>A_s</Sci> = {plot.asReq} mm²/m sits at d = {plot.d} {plot.unit}.
              The dotted lines are the one-way shear section at d from the face — V = {plot.vEd}{" "}
              kN/m against V_Rd {plot.vRd} kN/m
              {plot.onewayInside
                ? ""
                : " (the section falls outside the footing here, so it is not drawn)"}
              . Uniform pressure <Sci>q</Sci> = {plot.qApplied} kPa, utilisation <Sci>U</Sci> ={" "}
              {plot.utilisation}. No punching perimeter: a continuous strip under a uniform line
              load has no two-way action. Every dimension is the engine&apos;s.
            </>
          ),
          node: (
            <StripFootingSection
              code={plot.code}
              mode={plot.mode}
              B={plot.B}
              t={plot.t}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              cantilever={plot.cantilever}
              onewayOffset={plot.onewayOffset}
              onewayInside={plot.onewayInside}
              qApplied={plot.qApplied}
              mFace={plot.mFace}
              asReq={plot.asReq}
              vEd={plot.vEd}
              vRd={plot.vRd}
              utilisation={plot.utilisation}
            />
          ),
        },
        {
          id: "strip-footing-3d",
          title: "Strip footing — 3D view",
          group: "strip-footing",
          view: "3d",
          caption: (
            <>
              The same strip in 3D: the {plot.B} {plot.unit} footing as a 1 m block drawn to{" "}
              {plot.h != null ? (
                <>
                  the overall depth h = {plot.h} {plot.unit} (effective depth d = {plot.d}{" "}
                  {plot.unit})
                </>
              ) : (
                <>
                  the effective depth d = {plot.d} {plot.unit} — the payload carries no overall
                  depth h
                </>
              )}{" "}
              — with the {plot.t} {plot.unit} wall stub rising from it (1 m, stated nominal — the
              payload carries no wall height). The one-way shear section at d from the face is
              drawn in the 2D section, not here, and no bar layout is drawn — the payload carries
              no bar data. Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <StripFooting3D
              code={plot.code}
              B={plot.B}
              t={plot.t}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              qApplied={plot.qApplied}
              mFace={plot.mFace}
              asReq={plot.asReq}
              utilisation={plot.utilisation}
            />
          ),
        },
      ];
    }

    case "raft_plan": {
      const codeLabel = plot.code === "BS8110" ? "BS 8110" : plot.code === "ACI" ? "ACI 318" : "EC2";
      const punchSymbol = plot.code === "ACI" ? "b_o" : "u_1";
      const punchClause =
        plot.code === "BS8110"
          ? "the first perimeter at 1.5d (BS 8110-1 §3.7.7)"
          : plot.code === "ACI"
            ? "the critical perimeter at d/2 (ACI 318 §22.6)"
            : "the control perimeter at 2d (EC2 §6.4)";
      const punchWord =
        plot.code === "EC2"
          ? "control perimeter"
          : plot.code === "ACI"
            ? "critical perimeter"
            : "punching perimeter";
      const punchOutside = plot.punchWidth > plot.B || plot.punchLength > plot.L;
      return [
        {
          id: "raft-plan",
          title: "Raft plan — governing column, edge strips and punching",
          group: "raft-plan",
          view: "2d",
          caption: (
            <>
              Plan of the {plot.B} × {plot.L} {plot.unit} raft ({codeLabel}
              {plot.code === "BS8110" ? " §3.11" : plot.code === "ACI" ? " Ch. 13" : " §6"}). The
              governing column ({plot.bc} × {plot.hc} {plot.unit}) is drawn at the loaded corner its
              edge distances describe — faces {plot.edgeB} and {plot.edgeL} {plot.unit} from the
              edges — where the pressure peaks at <Sci>q_max</Sci> = {plot.qMax} kPa (average{" "}
              {plot.qAvg}, minimum {plot.qMin} kPa). The edge-strip moments at the column face are{" "}
              <Sci>M</Sci> = {plot.mB} (B) and {plot.mL} (L) kN·m/m, required steel <Sci>A_s</Sci>{" "}
              = {plot.asReq} mm²/m. The dotted lines are the one-way shear sections at d ={" "}
              {plot.d} {plot.unit} from the face; the dashed rectangle is the {punchWord}{" "}
              <Sci>{punchSymbol}</Sci> = {plot.punchPerimeter} {plot.unit} — {punchClause}.
              Utilisation <Sci>U</Sci> = {plot.utilisation}. Every dimension is the engine&apos;s.
              {punchOutside && (
                <> The punching perimeter extends beyond the raft edge — the check treats the
                governing column as interior, so the full perimeter is drawn and used.</>
              )}
              {(!plot.onewayInsideB || !plot.onewayInsideL) && (
                <> The one-way section at d from the face falls outside the raft
                {!plot.onewayInsideB && !plot.onewayInsideL
                  ? " in both directions"
                  : !plot.onewayInsideB
                    ? " in the B direction"
                    : " in the L direction"}
                , so it is not drawn there.</>
              )}{" "}
              No other column is drawn — the module carries no column grid and interior spans are
              not checked.
            </>
          ),
          node: (
            <RaftPlan
              code={plot.code}
              mode={plot.mode}
              B={plot.B}
              L={plot.L}
              bc={plot.bc}
              hc={plot.hc}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              edgeB={plot.edgeB}
              edgeL={plot.edgeL}
              onewayOffset={plot.onewayOffset}
              onewayInsideB={plot.onewayInsideB}
              onewayInsideL={plot.onewayInsideL}
              punchOffset={plot.punchOffset}
              punchPerimeter={plot.punchPerimeter}
              punchCornerRadius={plot.punchCornerRadius}
              punchWidth={plot.punchWidth}
              punchLength={plot.punchLength}
              qAvg={plot.qAvg}
              qMax={plot.qMax}
              qMin={plot.qMin}
              mB={plot.mB}
              mL={plot.mL}
              asReq={plot.asReq}
              utilisation={plot.utilisation}
            />
          ),
        },
        {
          id: "raft-plan-3d",
          title: "Raft — 3D view",
          group: "raft-plan",
          view: "3d",
          caption: (
            <>
              The same raft in 3D: the {plot.B} × {plot.L} {plot.unit} raft as a block drawn to{" "}
              {plot.h != null ? (
                <>
                  the overall depth h = {plot.h} {plot.unit} (effective depth d = {plot.d}{" "}
                  {plot.unit})
                </>
              ) : (
                <>
                  the effective depth d = {plot.d} {plot.unit} — the payload carries no overall
                  depth h
                </>
              )}{" "}
              — with the {plot.bc} × {plot.hc} {plot.unit} governing-column stub rising from the
              loaded corner (1 m, stated nominal — the payload carries no column height). The
              dashed outline on the top face is the {punchWord} <Sci>{punchSymbol}</Sci> ={" "}
              {plot.punchPerimeter} {plot.unit} — {punchClause}. The one-way shear section at d
              from the face is drawn in the 2D plan, not here, and no bar layout is drawn — the
              payload carries no bar data. Drag to orbit, or use Front / Iso / Top / Side.
              {punchOutside && (
                <> The punching perimeter extends beyond the raft edge — the check treats the
                governing column as interior, so the full perimeter is drawn and used.</>
              )}
            </>
          ),
          node: (
            <RaftPlan3D
              code={plot.code}
              B={plot.B}
              L={plot.L}
              bc={plot.bc}
              hc={plot.hc}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              edgeB={plot.edgeB}
              edgeL={plot.edgeL}
              punchOffset={plot.punchOffset}
              punchPerimeter={plot.punchPerimeter}
              punchCornerRadius={plot.punchCornerRadius}
              punchWidth={plot.punchWidth}
              punchLength={plot.punchLength}
              qMax={plot.qMax}
              qMin={plot.qMin}
            />
          ),
        },
      ];
    }

    case "combined_footing": {
      const codeLabel = plot.code === "BS8110" ? "BS 8110" : plot.code === "ACI" ? "ACI 318" : "EC2";
      const punchSymbol = plot.code === "ACI" ? "b_o" : "u_1";
      const offsetText = plot.code === "EC2" ? "2d" : plot.code === "ACI" ? "d/2" : "1.5d";
      const punchWord =
        plot.code === "EC2"
          ? "control perimeter"
          : plot.code === "ACI"
            ? "critical perimeter"
            : "punching perimeter";
      const anyClipped = plot.columns.some((c) => c.punchClipped);
      return [
        {
          id: "combined-footing-plan",
          title: "Combined footing — plan and bending-moment diagram",
          group: "combined-footing",
          view: "2d",
          caption: (
            <>
              {plot.shape === "trapezoidal" ? "Trapezoidal" : "Rectangular"} combined footing (
              {codeLabel}
              {plot.code === "BS8110" ? " §3.11" : plot.code === "ACI" ? " Ch. 13" : " §6"}):{" "}
              {plot.B1} → {plot.B2} {plot.unit} wide, {plot.L} {plot.unit} long, carrying{" "}
              {plot.columns[0]?.N} kN at {plot.a1} {plot.unit} and {plot.columns[1]?.N} kN at{" "}
              {plot.a2} {plot.unit} from the left end, with the resultant at {plot.xResultant}{" "}
              {plot.unit}. The moment diagram below the plan is the engine&apos;s own M(x):
              sagging <Sci>M_max,pos</Sci> = {plot.mPos} kN·m at {plot.xPos} {plot.unit}, hogging{" "}
              <Sci>M_max,neg</Sci> = {plot.mNeg} kN·m at {plot.xNeg} {plot.unit}. Longitudinal steel{" "}
              <Sci>A_s,long</Sci> = {plot.asLongReq} mm², transverse <Sci>A_s,trans</Sci> ={" "}
              {plot.asTransReq} mm²/m, applied pressure <Sci>q</Sci> = {plot.qApplied} kPa,
              utilisation <Sci>U</Sci> = {plot.utilisation}. The dashed rectangles are the{" "}
              {punchWord}s at {offsetText} from each column face
              {anyClipped && (
                <>, clipped to the footing outline where they run past an end, exactly as the
                checks used</>
              )}
              . Every dimension is the engine&apos;s.
            </>
          ),
          node: (
            <CombinedFootingPlan
              code={plot.code}
              shape={plot.shape}
              mode={plot.mode}
              B={plot.B}
              L={plot.L}
              B1={plot.B1}
              B2={plot.B2}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              a1={plot.a1}
              a2={plot.a2}
              xResultant={plot.xResultant}
              columns={plot.columns}
              xPos={plot.xPos}
              mPos={plot.mPos}
              xNeg={plot.xNeg}
              mNeg={plot.mNeg}
              moment={plot.moment}
              qApplied={plot.qApplied}
              asLongReq={plot.asLongReq}
              asTransReq={plot.asTransReq}
              utilisation={plot.utilisation}
            />
          ),
        },
        {
          id: "combined-footing-3d",
          title: "Combined footing — 3D view",
          group: "combined-footing",
          view: "3d",
          caption: (
            <>
              The same footing in 3D: the {plot.B1} → {plot.B2} {plot.unit} × {plot.L}{" "}
              {plot.unit} {plot.shape} block drawn to{" "}
              {plot.h != null ? (
                <>
                  the overall depth h = {plot.h} {plot.unit} (effective depth d = {plot.d}{" "}
                  {plot.unit})
                </>
              ) : (
                <>
                  the effective depth d = {plot.d} {plot.unit} — the payload carries no overall
                  depth h
                </>
              )}{" "}
              — with the two column stubs rising from it (1 m, stated nominal — the payload
              carries no column height). The dashed outlines on the top face are the {punchWord}s{" "}
              <Sci>{punchSymbol}</Sci> at {offsetText} from each column face
              {anyClipped && ", clipped to the footing outline where they run past an end"}. The
              moment diagram is drawn in the 2D plan, not here, and no bar layout is drawn — the
              payload carries no bar data. Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <CombinedFooting3D
              code={plot.code}
              shape={plot.shape}
              B={plot.B}
              L={plot.L}
              B1={plot.B1}
              B2={plot.B2}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              columns={plot.columns}
              qApplied={plot.qApplied}
              utilisation={plot.utilisation}
            />
          ),
        },
      ];
    }

    case "slab_oneway": {
      const codeLabel = plot.code === "BS8110" ? "BS 8110" : plot.code === "ACI" ? "ACI 318" : "EC2";
      const supportLabel =
        plot.support === "simply_supported"
          ? "simply supported"
          : plot.support === "one_end_continuous"
            ? "one end continuous (propped cantilever)"
            : plot.support === "both_ends_continuous"
              ? "both ends continuous (fixed–fixed)"
              : plot.support === "cantilever"
                ? "cantilever"
                : plot.support;
      return [
        {
          id: "slab-section",
          title: "One-way slab — longitudinal section of the 1 m strip",
          group: "slab-oneway",
          view: "2d",
          caption: (
            <>
              Longitudinal section of the 1 m strip ({codeLabel}, {supportLabel}): span{" "}
              {plot.L} {plot.unit} under w = {plot.w} kN/m². Span (sagging) moment{" "}
              <Sci>M_span</Sci> = {plot.mSpan} kN·m/m
              {plot.mSup > 0 && (
                <>
                  , support (hogging) moment <Sci>M_sup</Sci> = {plot.mSup} kN·m/m
                </>
              )}
              ; required main steel <Sci>A_s</Sci> = {plot.asReq} mm²/m at d = {plot.d}{" "}
              {plot.unit}
              {plot.asDist != null && (
                <>
                  , distribution steel <Sci>A_s,trans</Sci> = {plot.asDist} mm²/m
                </>
              )}
              ; shear V = {plot.vEd} kN/m (V_Rd {plot.vRd} kN/m); required depth{" "}
              <Sci>d_req</Sci> = {plot.dReq} {plot.unit}; utilisation <Sci>U</Sci> ={" "}
              {plot.utilisation}. The depth is exaggerated for legibility — the span is to scale.
              Every number is the engine&apos;s.
              {plot.column && (
                <>
                  {" "}
                  Punching is checked at a {plot.column.bc} × {plot.column.hc} {plot.unit} column
                  carrying {plot.column.N} kN; its position along the span is not an input, so no
                  column is drawn.
                </>
              )}
            </>
          ),
          node: (
            <SlabSection
              code={plot.code}
              mode={plot.mode}
              support={plot.support}
              L={plot.L}
              w={plot.w}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              mSpan={plot.mSpan}
              mSup={plot.mSup}
              asReq={plot.asReq}
              asDist={plot.asDist}
              vEd={plot.vEd}
              vRd={plot.vRd}
              dReq={plot.dReq}
              column={plot.column}
              utilisation={plot.utilisation}
            />
          ),
        },
        {
          id: "slab-oneway-3d",
          title: "One-way slab — 3D view",
          group: "slab-oneway",
          view: "3d",
          caption: (
            <>
              The same 1 m strip in 3D: {plot.L} {plot.unit} long, 1 m wide, drawn to{" "}
              {plot.h != null ? (
                <>
                  the overall depth h = {plot.h} {plot.unit} (effective depth d = {plot.d}{" "}
                  {plot.unit})
                </>
              ) : (
                <>
                  the effective depth d = {plot.d} {plot.unit} — the payload carries no overall
                  depth h
                </>
              )}
              . The moments and steel are drawn in the 2D section, not here, and no bar layout is
              drawn — the payload carries no bar data. Drag to orbit, or use Front / Iso / Top /
              Side.
            </>
          ),
          node: (
            <SlabBlock3D
              Lx={plot.L}
              Ly={1000}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              caption="1 m strip — the module designs a 1 m wide strip."
            />
          ),
        },
      ];
    }

    case "slab_twoway": {
      const edgeLabel =
        plot.edge === "interior"
          ? "interior panel — four edges continuous"
          : plot.edge.replaceAll("_", " ");
      return [
        {
          id: "slab-twoway-plan",
          title: "Two-way slab — panel plan with middle-strip moments",
          group: "slab-twoway",
          view: "2d",
          caption: (
            <>
              Plan of the {plot.lx} × {plot.ly} {plot.unit} panel ({edgeLabel}, BS 8110-1
              Tables 3.13/3.14). Middle-strip moments (kN·m/m): short span — support{" "}
              <Sci>m_sx,sup</Sci> = {plot.mSxSup}, span <Sci>m_sx,span</Sci> = {plot.mSxSpan};
              long span — support <Sci>m_sy,sup</Sci> = {plot.mSySup}, span{" "}
              <Sci>m_sy,span</Sci> = {plot.mSySpan}. Required steel <Sci>A_sx</Sci> ={" "}
              {plot.asxReq} mm²/m, <Sci>A_sy</Sci> = {plot.asyReq} mm²/m; shear V = {plot.vEd}{" "}
              kN/m (V_Rd {plot.vRd} kN/m); required depth <Sci>d_req</Sci> = {plot.dReq}{" "}
              {plot.unit}; utilisation <Sci>U</Sci> = {plot.utilisation}. The shaded bands are the
              middle strips (central 3/4 each way, §3.5.3.5); a zero support moment means no
              continuous edge in that direction, so no support callout is drawn there. Every
              number is the engine&apos;s.
            </>
          ),
          node: (
            <SlabTwoWayPlan
              code={plot.code}
              edge={plot.edge}
              lx={plot.lx}
              ly={plot.ly}
              d={plot.d}
              dy={plot.dy}
              h={plot.h}
              unit={plot.unit}
              mSxSup={plot.mSxSup}
              mSxSpan={plot.mSxSpan}
              mSySup={plot.mSySup}
              mSySpan={plot.mSySpan}
              asxReq={plot.asxReq}
              asyReq={plot.asyReq}
              vEd={plot.vEd}
              vRd={plot.vRd}
              dReq={plot.dReq}
              utilisation={plot.utilisation}
            />
          ),
        },
        {
          id: "slab-twoway-3d",
          title: "Two-way slab — 3D view",
          group: "slab-twoway",
          view: "3d",
          caption: (
            <>
              The same panel in 3D: {plot.lx} × {plot.ly} {plot.unit}, drawn to{" "}
              {plot.h != null ? (
                <>
                  the overall depth h = {plot.h} {plot.unit} (effective depth d = {plot.d}{" "}
                  {plot.unit})
                </>
              ) : (
                <>
                  the effective depth d = {plot.d} {plot.unit} — the payload carries no overall
                  depth h
                </>
              )}
              . The middle-strip moments are drawn in the 2D plan, not here, and no bar layout is
              drawn — the payload carries no bar data. Drag to orbit, or use Front / Iso / Top /
              Side.
            </>
          ),
          node: (
            <SlabBlock3D
              Lx={plot.lx}
              Ly={plot.ly}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              caption="Middle-strip moments are in the 2D plan."
            />
          ),
        },
      ];
    }

    case "slab_ddm": {
      return [
        {
          id: "slab-ddm-plan",
          title: "DDM design strip — end span and interior span",
          group: "slab-ddm",
          view: "2d",
          caption: (
            <>
              Plan of the Direct Design Method strip (ACI 318-19 §8.10): {plot.l2}{" "}
              {plot.unit} wide over an end span and an interior span of {plot.l1} {plot.unit}{" "}
              each (clear span {plot.ln} {plot.unit}), columns {plot.c1} × {plot.c2}{" "}
              {plot.unit}. Total static moment <Sci>M_o</Sci> = {plot.M0} kN·m; the five totals
              are exterior negative {plot.moments.ext_neg}, end-span positive{" "}
              {plot.moments.pos_end}, interior negative {plot.moments.int_neg}, interior-span
              negative {plot.moments.neg_int} and interior-span positive {plot.moments.pos_int}{" "}
              kN·m — each split between the column strip ({plot.bCol} {plot.unit} wide) and the
              middle strip ({plot.bMid} {plot.unit}). Governing steel <Sci>A_s</Sci> ={" "}
              {plot.asReq} mm², utilisation <Sci>U</Sci> = {plot.utilisation}. Only two spans are
              drawn of the floor&apos;s {plot.spans1} × {plot.spans2} — the distribution repeats
              span by span. Every number is the engine&apos;s.
            </>
          ),
          node: (
            <SlabDdmPlan
              code={plot.code}
              l1={plot.l1}
              l2={plot.l2}
              ln={plot.ln}
              c1={plot.c1}
              c2={plot.c2}
              spans1={plot.spans1}
              spans2={plot.spans2}
              bCol={plot.bCol}
              bMid={plot.bMid}
              h={plot.h}
              d={plot.d}
              unit={plot.unit}
              M0={plot.M0}
              moments={plot.moments}
              colMoments={plot.colMoments}
              midMoments={plot.midMoments}
              asReq={plot.asReq}
              utilisation={plot.utilisation}
            />
          ),
        },
        {
          id: "slab-ddm-3d",
          title: "DDM flat plate — 3D view",
          group: "slab-ddm",
          view: "3d",
          caption: (
            <>
              The same strip in 3D: {2 * plot.l1} × {plot.l2} {plot.unit} (end span + interior
              span), drawn to the overall depth h = {plot.h} {plot.unit} (effective depth d ={" "}
              {plot.d} {plot.unit}) — with the three column stubs rising from it (1 m, stated
              nominal — the payload carries no column height). The strip moments and their
              column/middle split are drawn in the 2D plan, not here, and no bar layout is drawn
              — the payload carries no bar data. Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <SlabBlock3D
              Lx={2 * plot.l1}
              Ly={plot.l2}
              d={plot.d}
              h={plot.h}
              unit={plot.unit}
              columns={[
                { x: 0, z: plot.l2 / 2, w: plot.c1, d: plot.c2, label: `${plot.c1} × ${plot.c2}` },
                { x: plot.l1, z: plot.l2 / 2, w: plot.c1, d: plot.c2, label: `${plot.c1} × ${plot.c2}` },
                { x: 2 * plot.l1, z: plot.l2 / 2, w: plot.c1, d: plot.c2, label: `${plot.c1} × ${plot.c2}` },
              ]}
              caption="End span + one interior span of the floor."
            />
          ),
        },
      ];
    }

    case "bbs_schedule": {
      // 2D only, by decision: a developed length is a 1-D quantity with no
      // 3D geometry to show, so no 3D view is faked (GUARDRAILS.md §9).
      return [
        {
          id: "bbs-schedule",
          title: "Bar bending schedule — developed lengths",
          caption: (
            <>
              The schedule drawn as developed lengths: each bar is its segment lengths laid end to
              end (the segments are the geometry — shape codes are labels only), with the hook
              allowance hatched. {plot.rows.length} marks, {plot.totalBars} bars,{" "}
              {plot.totalLengthM} m of bar, {plot.totalWeightKg} kg net
              {plot.wastePct > 0 && (
                <>
                  {" "}
                  ({plot.totalWeightWithWasteKg} kg with {plot.wastePct}% wastage)
                </>
              )}
              . Every length and weight is the engine&apos;s.
            </>
          ),
          node: (
            <BbsSchedule
              rows={plot.rows}
              totalWeightKg={plot.totalWeightKg}
              totalWeightWithWasteKg={plot.totalWeightWithWasteKg}
              totalLengthM={plot.totalLengthM}
              totalBars={plot.totalBars}
              wastePct={plot.wastePct}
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
      // question asked: the e–log σ′ compression curve (settlement magnitude by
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

    // ---- Group C: geotechnical -------------------------------------------
    case "permeability_test": {
      // Head modes: the permeameter in section (2D) and in 3D. Hazen is a
      // grain-size estimate with no apparatus — a log D10 scale only.
      if (plot.mode === "hazen") {
        return [
          {
            id: "permeability-hazen",
            title: "Hazen estimate — D10 on the log scale",
            caption: (
              <>
                Hazen&apos;s estimate k ≈ C·D₁₀² = {plot.kMs ?? "—"} m/s (C = {plot.hazenC ?? "—"}, D₁₀ ={" "}
                {plot.d10Mm ?? "—"} mm), marked on a log D₁₀ scale from 0.1 to 3.0 mm — the range Hazen&apos;s
                relation is valid for. An estimate from a grain size, not a measured flow: there is no
                apparatus to draw, so this method has no 3D view.
              </>
            ),
            node: (
              <PermeabilityDiagram
                mode={plot.mode}
                kMs={plot.kMs}
                kCmS={plot.kCmS}
                band={plot.band}
                lengthMm={plot.lengthMm}
                diameterMm={plot.diameterMm}
                timeS={plot.timeS}
                volumeCm3={plot.volumeCm3}
                headMm={plot.headMm}
                standpipeDiameterMm={plot.standpipeDiameterMm}
                h1Mm={plot.h1Mm}
                h2Mm={plot.h2Mm}
                d10Mm={plot.d10Mm}
                hazenC={plot.hazenC}
              />
            ),
          },
        ];
      }
      return [
        {
          id: "permeability",
          title: "Permeameter — section",
          group: "permeability",
          view: "2d",
          caption: (
            <>
              The permeameter in section: the soil specimen of diameter {plot.diameterMm ?? "—"} mm and length{" "}
              {plot.lengthMm ?? "—"} mm, the head driving the flow
              {plot.mode === "constant_head" ? (
                <> (constant head h = {plot.headMm ?? "—"} mm, volume {plot.volumeCm3 ?? "—"} cm³ in{" "}
                  {plot.timeS ?? "—"} s)</>
              ) : (
                <> (falling head from h₁ = {plot.h1Mm ?? "—"} mm to h₂ = {plot.h2Mm ?? "—"} mm in{" "}
                  {plot.timeS ?? "—"} s through a standpipe of diameter {plot.standpipeDiameterMm ?? "—"} mm)</>
              )}
              , and the measured permeability k = {plot.kMs ?? "—"} m/s ({plot.kCmS ?? "—"} cm/s,{" "}
              {plot.band ?? "—"}). Heights are to one scale; widths are fixed so the specimen stays
              readable. Every value is the engine&apos;s.
            </>
          ),
          node: (
            <PermeabilityDiagram
              mode={plot.mode}
              kMs={plot.kMs}
              kCmS={plot.kCmS}
              band={plot.band}
              lengthMm={plot.lengthMm}
              diameterMm={plot.diameterMm}
              timeS={plot.timeS}
              volumeCm3={plot.volumeCm3}
              headMm={plot.headMm}
              standpipeDiameterMm={plot.standpipeDiameterMm}
              h1Mm={plot.h1Mm}
              h2Mm={plot.h2Mm}
              d10Mm={plot.d10Mm}
              hazenC={plot.hazenC}
            />
          ),
        },
        {
          id: "permeability-3d",
          title: "Permeameter — 3D view",
          group: "permeability",
          view: "3d",
          caption: (
            <>
              The same permeameter in 3D: the specimen cylinder (diameter {plot.diameterMm ?? "—"} mm,
              length {plot.lengthMm ?? "—"} mm) with the water above it
              {plot.mode === "falling_head" ? <> through the standpipe</> : null}. k ={" "}
              {plot.kMs ?? "—"} m/s. Drag to orbit, or use Front / Iso / Top / Side. Every value is
              the engine&apos;s.
            </>
          ),
          node: (
            <Permeability3D
              mode={plot.mode}
              kMs={plot.kMs}
              kCmS={plot.kCmS}
              band={plot.band}
              lengthMm={plot.lengthMm}
              diameterMm={plot.diameterMm}
              headMm={plot.headMm}
              standpipeDiameterMm={plot.standpipeDiameterMm}
              h1Mm={plot.h1Mm}
              h2Mm={plot.h2Mm}
            />
          ),
        },
      ];
    }

    case "cbr_curve": {
      // 2D-only by design: a load–penetration test curve, not geometry.
      return [
        {
          id: "cbr-curve",
          title: "Load–penetration curve",
          caption: (
            <>
              The measured load against penetration (solid) against the standard crushed-stone load
              (dashed): CBR = {plot.cbr25 ?? "—"}% at 2.5 mm and {plot.cbr50 ?? "—"}% at 5.0 mm, so the
              governing CBR is {plot.governing ?? "—"}% at {plot.governingAt ?? "—"}
              {plot.mr != null ? (
                <> — the resilient modulus from the governing value is M_r = {plot.mr} MPa (only for CBR ≤ 10%)</>
              ) : null}
              . A chart, not geometry: this method has no 3D view.
            </>
          ),
          node: (
            <CbrCurve
              testPoints={plot.testPoints}
              standardPoints={plot.standardPoints}
              cbr25={plot.cbr25}
              cbr50={plot.cbr50}
              governing={plot.governing}
              governingAt={plot.governingAt}
              mr={plot.mr}
              description={plot.description}
            />
          ),
        },
      ];
    }

    case "settlement_profile": {
      return [
        {
          id: "settlement-profile",
          title: "Layered profile — footing & settlement",
          group: "settlement",
          view: "2d",
          caption: (
            <>
              The footing ({plot.B ?? "—"} × {plot.L ?? "—"} m, {plot.shape ?? "—"}, Df ={" "}
              {plot.Df ?? "—"} m) over its layered profile under q = {plot.q ?? "—"} kPa, by the{" "}
              {plot.method === "schmertmann" ? "Schmertmann" : "elastic"} method: immediate settlement{" "}
              S_i = {plot.sIMm ?? "—"} mm against an allowable {plot.sAllowMm ?? "—"} mm (U ={" "}
              {plot.utilisation ?? "—"}).
              {plot.method === "schmertmann" ? (
                <> The I_z triangle on the shared depth axis peaks at I_zp = {plot.izp ?? "—"} at z_p ={" "}
                  {plot.zpM ?? "—"} m and reaches zero at z_inf = {plot.zinfM ?? "—"} m.</>
              ) : (
                <> The elastic method names no influence depth, so the soil is drawn to the 2B display depth — a display choice, not a result.</>
              )}{" "}
              The settlement arrow is fixed-length: millimetres against metres are not to scale.
            </>
          ),
          node: (
            <SettlementProfile
              method={plot.method}
              shape={plot.shape}
              B={plot.B}
              L={plot.L}
              Df={plot.Df}
              q={plot.q}
              // The elastic footer prints "I = … (…)" from these; the
              // mapper used to drop them and the footer read "undefined".
              position={plot.position}
              IFactor={plot.IFactor}
              sIMm={plot.sIMm}
              sTotalMm={plot.sTotalMm}
              sAllowMm={plot.sAllowMm}
              utilisation={plot.utilisation}
              layers={plot.layers}
              izPoints={plot.izPoints}
              izp={plot.izp}
              zpM={plot.zpM}
              zinfM={plot.zinfM}
            />
          ),
        },
        {
          id: "settlement-3d",
          title: "Layered profile — 3D view",
          group: "settlement",
          view: "3d",
          caption: (
            <>
              The same footing over its layers in 3D, plan {plot.B ?? "—"} × {plot.L ?? "—"} m. S_i ={" "}
              {plot.sIMm ?? "—"} mm, S = {plot.sTotalMm ?? "—"} mm vs S_allow = {plot.sAllowMm ?? "—"} mm
              (U = {plot.utilisation ?? "—"}). The settlement is millimetres against metres and is
              labelled, not drawn displaced. Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <Settlement3D
              method={plot.method}
              B={plot.B}
              L={plot.L}
              Df={plot.Df}
              q={plot.q}
              sIMm={plot.sIMm}
              sTotalMm={plot.sTotalMm}
              sAllowMm={plot.sAllowMm}
              utilisation={plot.utilisation}
              layers={plot.layers}
            />
          ),
        },
        {
          id: "settlement-bars",
          title: "Settlement vs allowable",
          caption: (
            <>
              Immediate, consolidation (where one was supplied) and total settlement against the
              allowable {plot.sAllowMm ?? "—"} mm — the total past the dashed line is the exceedance
              the run reports as an anomaly. A chart, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <SettlementBars
              sIMm={plot.sIMm}
              sCMm={plot.sCMm}
              sTotalMm={plot.sTotalMm}
              sAllowMm={plot.sAllowMm}
              utilisation={plot.utilisation}
            />
          ),
        },
      ];
    }

    case "phase_diagram": {
      return [
        {
          id: "phase-diagram",
          title: "Three-phase diagram — volumes & masses",
          group: "phase",
          view: "2d",
          caption: (
            <>
              The classic three-phase diagram: volumes per unit volume of solids (V_s = 1) beside
              masses per unit mass of solids (M_s = 1). e = {plot.e ?? "—"}, w = {plot.wPct ?? "—"}%,{" "}
              G_s = {plot.Gs ?? "—"}; n = {plot.nPct ?? "—"}%, S_r = {plot.srPct ?? "—"}%, γ_d ={" "}
              {plot.gammaD ?? "—"} kN/m³, γ = {plot.gamma ?? "—"} kN/m³. Block heights are relative
              within each column — volumes and masses are different quantities. When S_r exceeds
              100% the air volume goes negative and no air block is drawn.
            </>
          ),
          node: (
            <PhaseDiagram
              e={plot.e}
              wPct={plot.wPct}
              Gs={plot.Gs}
              nPct={plot.nPct}
              srPct={plot.srPct}
              gammaD={plot.gammaD}
              gamma={plot.gamma}
              Vs={plot.Vs}
              Vw={plot.Vw}
              Va={plot.Va}
              Vv={plot.Vv}
              Vt={plot.Vt}
              Ms={plot.Ms}
              Mw={plot.Mw}
            />
          ),
        },
        {
          id: "phase-diagram-3d",
          title: "Three-phase diagram — 3D view",
          group: "phase",
          view: "3d",
          caption: (
            <>
              The same volumes and masses in 3D — the volume column beside the mass column, plan
              1 m × 1 m (stated nominal; the payload carries relative volumes and masses). Drag to
              orbit, or use Front / Iso / Top / Side. Every value is the engine&apos;s.
            </>
          ),
          node: (
            <PhaseDiagram3D
              nPct={plot.nPct}
              srPct={plot.srPct}
              gammaD={plot.gammaD}
              gamma={plot.gamma}
              Vs={plot.Vs}
              Vw={plot.Vw}
              Va={plot.Va}
              Ms={plot.Ms}
              Mw={plot.Mw}
            />
          ),
        },
      ];
    }

    case "spt_cpt": {
      if (plot.mode === "spt") {
        // 2D-only by design: a correction chain chart, not geometry.
        return [
          {
            id: "spt-chain",
            title: "SPT correction chain — N → N60 → (N1)60",
            caption: (
              <>
                The raw blow count corrected step by step: N = {plot.N ?? "—"} blows/300 mm → N60 ={" "}
                {plot.N60 ?? "—"} → (N1)60 = {plot.N1_60 ?? "—"}, with each factor labelled
                (C_E = {plot.CE ?? "—"}, C_R = {plot.CR ?? "—"}, C_S = {plot.CS ?? "—"}, C_B ={" "}
                {plot.CB ?? "—"}, C_n = {plot.Cn ?? "—"}).
                {plot.phi != null ? (
                  <> The correlations give φ′ = {plot.phi}° (Wolff 1989, fit to Peck et al. 1974, EMPIRICAL)</>
                ) : (
                  <> φ′ is withheld — (N1)60 lies outside the stated range</>
                )}
                {plot.Dr != null ? (
                  <>, D_r = {plot.Dr}% (Skempton 1986, EMPIRICAL).</>
                ) : (
                  <>; D_r is withheld.</>
                )}{" "}
                A chart, not geometry: this method has no 3D view.
              </>
            ),
            node: (
              <SptChainChart
                N={plot.N}
                N60={plot.N60}
                N1_60={plot.N1_60}
                CE={plot.CE}
                CR={plot.CR}
                CS={plot.CS}
                CB={plot.CB}
                Cn={plot.Cn}
                phi={plot.phi}
                Dr={plot.Dr}
              />
            ),
          },
        ];
      }
      // CPT: the cone sounding in section, plus the Robertson SBT chart
      // when sleeve friction was measured. 2D-only by design: the cone is
      // drawn nominally (no cone dimensions are inputs), so no 3D view.
      const figures: PlotFigure[] = [
        {
          id: "cpt-cone",
          title: "Cone sounding — section",
          caption: (
            <>
              The cone sounding in {plot.soil ?? "—"}: corrected cone resistance q_t ={" "}
              {plot.qt ?? "—"} kPa at the tip, against σ_v = {plot.sigmaV ?? "—"} kPa and σ′_v ={" "}
              {plot.sigmaVEff ?? "—"} kPa
              {plot.fs != null ? <> with sleeve friction f_s = {plot.fs} kPa</> : null}
              {plot.phi != null ? (
                <>; φ′ = {plot.phi}° (Robertson &amp; Campanella 1983, EMPIRICAL)</>
              ) : null}
              {plot.su != null ? (
                <>; s_u = (q_t − σ_v)/N_k = {plot.su} kPa (EMPIRICAL)</>
              ) : null}
              . The cone is drawn nominally — no cone dimensions are inputs — so this method has no
              3D view.
            </>
          ),
          node: (
            <CptConeDiagram
              soil={plot.soil}
              qt={plot.qt}
              sigmaV={plot.sigmaV}
              sigmaVEff={plot.sigmaVEff}
              fs={plot.fs}
              phi={plot.phi}
              su={plot.su}
              Ic={plot.Ic}
              zone={plot.zone}
            />
          ),
        },
      ];
      if (plot.fs != null && plot.Qt != null && plot.Fr != null && plot.Ic != null) {
        figures.push({
          id: "cpt-sbt",
          title: "Soil behaviour type — Robertson (1990)",
          caption: (
            <>
              The sounding&apos;s point (Q_t = {plot.Qt}, F_r = {plot.Fr}%) on Robertson&apos;s (1990)
              soil behaviour type chart: I_c = {plot.Ic} — {plot.zone ?? "—"}. The circles are the
              I_c zone boundaries (1.31, 2.05, 2.60, 2.95, 3.60); both axes are logarithmic with the
              same pixels per decade, so the circles stay circles. A chart, not geometry: no 3D view.
            </>
          ),
          node: <SbtChart Qt={plot.Qt} Fr={plot.Fr} Ic={plot.Ic} zone={plot.zone} />,
        });
      }
      return figures;
    }

    case "pile_capacity": {
      return [
        {
          id: "pile-capacity",
          title: "Single pile — elevation",
          group: "pile",
          view: "2d",
          caption: (
            <>
              The single pile in {plot.soil ?? "—"} ({plot.code ?? "—"}): D = {plot.D ?? "—"} m, L ={" "}
              {plot.L ?? "—"} m; shaft Q_s = {plot.Qs ?? "—"} kN (f_s = {plot.fs ?? "—"} kPa) and base{" "}
              Q_b = {plot.Qb ?? "—"} kN (q_b = {plot.qb ?? "—"} kPa) give Q_u = {plot.Qult ?? "—"} kN,{" "}
              {plot.allowableLabel ?? "Q_a"} = {plot.allowable ?? "—"} kN
              {plot.Q != null ? (
                <> against an applied load of {plot.Q} kN (U = {plot.utilisation ?? "—"})</>
              ) : null}
              {plot.cap ? (
                <>; the pile cap ({plot.cap.Bm} × {plot.cap.Lm} m on {plot.cap.nPiles} piles, U_cap ={" "}
                  {plot.cap.UCap}) sits over the pile — one pile of the grid is drawn.</>
              ) : (
                <>.</>
              )}{" "}
              The pile width is fixed so the pile stays readable; only the length is to scale.
            </>
          ),
          node: (
            <PileCapacityDiagram
              D={plot.D}
              L={plot.L}
              soil={plot.soil}
              code={plot.code}
              Q={plot.Q}
              Qs={plot.Qs}
              Qb={plot.Qb}
              Qult={plot.Qult}
              allowable={plot.allowable}
              allowableLabel={plot.allowableLabel}
              fs={plot.fs}
              qb={plot.qb}
              utilisation={plot.utilisation}
              cap={plot.cap}
            />
          ),
        },
        {
          id: "pile-capacity-3d",
          title: "Single pile — 3D view",
          group: "pile",
          view: "3d",
          caption: (
            <>
              The same pile in 3D — an upright cylinder of diameter {plot.D ?? "—"} m and length{" "}
              {plot.L ?? "—"} m below the ground
              {plot.cap ? (
                <>, with the cap block and column stub over it.</>
              ) : (
                <>.</>
              )}{" "}
              Drag to orbit, or use Front / Iso / Top / Side. Every value is the engine&apos;s.
            </>
          ),
          node: (
            <PileCapacity3D
              D={plot.D}
              L={plot.L}
              soil={plot.soil}
              Qs={plot.Qs}
              Qb={plot.Qb}
              Qult={plot.Qult}
              allowable={plot.allowable}
              allowableLabel={plot.allowableLabel}
              cap={plot.cap}
            />
          ),
        },
        {
          id: "pile-resistance",
          title: "Resistance vs depth",
          caption: (
            <>
              Shaft, base and ultimate resistance against depth to {plot.L ?? "—"} m — the engine&apos;s
              own curve, re-evaluated at shorter embedded lengths: shaft and base resistance grow
              with depth as more of the pile is embedded. A chart, not geometry: this figure has no
              3D view.
            </>
          ),
          node: (
            <PileResistanceChart
              L={plot.L}
              curve={plot.curve}
              Qs={plot.Qs}
              Qb={plot.Qb}
              Qult={plot.Qult}
            />
          ),
        },
      ];
    }

    case "pile_group": {
      return [
        {
          id: "pile-group-plan",
          title: "Pile group plan",
          group: "pile-group",
          view: "2d",
          caption: (
            <>
              The group in plan: {plot.rows ?? "—"} × {plot.cols ?? "—"} piles ({plot.n ?? "—"} in all)
              of {plot.D ?? "—"} m diameter at {plot.spacing ?? "—"} m spacing, with the dashed block{" "}
              {plot.Bx ?? "—"} × {plot.By ?? "—"} m around the outside of the outer piles. Group
              capacity Q_u,group = {plot.QuGroup ?? "—"} kN — {plot.governs ?? "—"} failure governs.
            </>
          ),
          node: (
            <PileGroupPlan
              rows={plot.rows}
              cols={plot.cols}
              n={plot.n}
              spacing={plot.spacing}
              D={plot.D}
              Bx={plot.Bx}
              By={plot.By}
              QuGroup={plot.QuGroup}
              governs={plot.governs}
            />
          ),
        },
        {
          id: "pile-group-3d",
          title: "Pile group — 3D view",
          group: "pile-group",
          view: "3d",
          caption: (
            <>
              The same group in 3D: each pile an upright cylinder of diameter {plot.D ?? "—"} m and
              length {plot.L ?? "—"} m at its grid position; the block {plot.Bx ?? "—"} ×{" "}
              {plot.By ?? "—"} m is drawn as edge lines only — a solid block would hide the piles
              inside it. Drag to orbit, or use Front / Iso / Top / Side. Every value is the
              engine&apos;s.
            </>
          ),
          node: (
            <PileGroup3D
              rows={plot.rows}
              cols={plot.cols}
              n={plot.n}
              spacing={plot.spacing}
              D={plot.D}
              L={plot.L}
              Bx={plot.Bx}
              By={plot.By}
              QuGroup={plot.QuGroup}
              governs={plot.governs}
            />
          ),
        },
        {
          id: "pile-group-bars",
          title: "Individual vs block capacity",
          caption: (
            <>
              Individual capacity Q_u,ind = {plot.QuInd ?? "—"} kN ({plot.n ?? "—"} single piles at{" "}
              {plot.QuSingle ?? "—"} kN each) against block capacity Q_u,block = {plot.QuBlock ?? "—"}{" "}
              kN (shaft {plot.QsBlock ?? "—"} kN + base {plot.QbBlock ?? "—"} kN): the group capacity
              is the smaller, Q_u,group = {plot.QuGroup ?? "—"} kN, so {plot.governs ?? "—"} failure
              governs. A chart, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <PileGroupBars
              n={plot.n}
              QuSingle={plot.QuSingle}
              QuInd={plot.QuInd}
              QsBlock={plot.QsBlock}
              QbBlock={plot.QbBlock}
              QuBlock={plot.QuBlock}
              QuGroup={plot.QuGroup}
              governs={plot.governs}
            />
          ),
        },
      ];
    }

    // ---- Group D: hydraulics / water / environment ----

    case "hydrostatic_pressure":
      return [
        {
          id: "hydrostatic-pressure",
          title: "Hydrostatic pressure on a vertical gate",
          group: "hydrostatic",
          view: "2d",
          caption: (
            <>
              Gauge pressure grows linearly with depth (p = ρgh): {plot.pTop} {plot.pressureUnit} at the
              gate&apos;s top edge, {plot.pBottom} {plot.pressureUnit} at its bottom, so the pressure diagram
              is a trapezoid. The resultant F = {plot.force} {plot.forceUnit} acts at the centroid,{" "}
              {plot.centroidDepth} {plot.lengthUnit} deep, where the pressure is {plot.pCentroid}{" "}
              {plot.pressureUnit}.
            </>
          ),
          node: (
            <HydrostaticDiagram
              depth={plot.depth}
              topDepth={plot.topDepth}
              gateHeight={plot.gateHeight}
              gateWidth={plot.gateWidth}
              area={plot.area}
              pTop={plot.pTop}
              pBottom={plot.pBottom}
              pCentroid={plot.pCentroid}
              centroidDepth={plot.centroidDepth}
              force={plot.force}
              pGauge={plot.pGauge}
              pAbs={plot.pAbs}
              head={plot.head}
              lengthUnit={plot.lengthUnit}
              pressureUnit={plot.pressureUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
        {
          id: "hydrostatic-pressure-3d",
          title: "Hydrostatic pressure — 3D view",
          group: "hydrostatic",
          view: "3d",
          caption: (
            <>
              The same pressure distribution as a prism, extruded across the gate width. Its horizontal
              extent is pressure on a display scale (the deepest pressure maps to 0.75 × the gate height)
              — read pressures off the 2D triangle, not the 3D lengths. Drag to orbit, or use Front / Iso /
              Top / Side.
            </>
          ),
          node: (
            <Hydrostatic3D
              depth={plot.depth}
              topDepth={plot.topDepth}
              gateHeight={plot.gateHeight}
              gateWidth={plot.gateWidth}
              area={plot.area}
              pTop={plot.pTop}
              pBottom={plot.pBottom}
              pCentroid={plot.pCentroid}
              centroidDepth={plot.centroidDepth}
              force={plot.force}
              pGauge={plot.pGauge}
              pAbs={plot.pAbs}
              head={plot.head}
              lengthUnit={plot.lengthUnit}
              pressureUnit={plot.pressureUnit}
              forceUnit={plot.forceUnit}
            />
          ),
        },
      ];

    case "venturi_meter":
      return [
        {
          id: "venturi-meter",
          title: "Venturi meter — velocities & head difference",
          group: "venturi",
          view: "2d",
          caption: (
            <>
              The pipe narrows from D₁ = {plot.D1} {plot.lengthUnit} to a throat of D₂ = {plot.D2}{" "}
              {plot.lengthUnit}, so the velocity rises from {plot.V1} to {plot.V2} {plot.velocityUnit} and
              the pressure falls by Δp = {plot.dp} {plot.pressureUnit}. The two standpipes show the same
              drop as a head difference Δh = {plot.dh} {plot.lengthUnit}. Diameters are to one scale; the
              cone lengths are nominal (the module carries none) and the standpipe levels differ by Δh
              only — their absolute heights are nominal.
            </>
          ),
          node: (
            <VenturiDiagram
              D1={plot.D1}
              D2={plot.D2}
              Q={plot.Q}
              A1={plot.A1}
              A2={plot.A2}
              V1={plot.V1}
              V2={plot.V2}
              dp={plot.dp}
              dh={plot.dh}
              lengthUnit={plot.lengthUnit}
              velocityUnit={plot.velocityUnit}
              pressureUnit={plot.pressureUnit}
            />
          ),
        },
        {
          id: "venturi-meter-3d",
          title: "Venturi meter — 3D view",
          group: "venturi",
          view: "3d",
          caption: (
            <>
              The meter as one horizontal run: upstream pipe, contraction cone, throat and diffuser.
              Diameters are to scale; the segment lengths are nominal (the module carries no cone lengths).
              The head difference Δh = {plot.dh} {plot.lengthUnit} reads off the 2D view&apos;s standpipes.
              Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <Venturi3D
              D1={plot.D1}
              D2={plot.D2}
              Q={plot.Q}
              A1={plot.A1}
              A2={plot.A2}
              V1={plot.V1}
              V2={plot.V2}
              dp={plot.dp}
              dh={plot.dh}
              lengthUnit={plot.lengthUnit}
              velocityUnit={plot.velocityUnit}
              pressureUnit={plot.pressureUnit}
            />
          ),
        },
      ];

    case "rational_profile":
      return [
        {
          id: "rational-profile",
          title: "Catchment flow-path profile",
          caption: (
            <>
              The longest flow path, {plot.flowPathM} {plot.lengthUnit} at a uniform slope of{" "}
              {plot.slope}, falls {plot.dropM} {plot.lengthUnit} from the farthest point to the outlet.
              Water from the farthest point takes T_c = {plot.TcMin} min to arrive; with C ={" "}
              {plot.runoffCoefficient} and i = {plot.intensityMmHr} mm/hr over {plot.areaKm2} km² the peak
              is Q_p = {plot.Qp} {plot.dischargeUnit}. A profile, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <RationalProfile
              areaKm2={plot.areaKm2}
              runoffCoefficient={plot.runoffCoefficient}
              flowPathM={plot.flowPathM}
              slope={plot.slope}
              dropM={plot.dropM}
              TcMin={plot.TcMin}
              intensityMmHr={plot.intensityMmHr}
              Qp={plot.Qp}
              q={plot.q}
              lengthUnit={plot.lengthUnit}
              dischargeUnit={plot.dischargeUnit}
            />
          ),
        },
      ];

    // --- Group E: transport / survey / materials / maths -----------------

    case "sight_distance":
      return [
        {
          id: "sight-distance",
          title: "Sight distance — road profile",
          group: "sight-distance",
          view: "2d",
          caption: (
            <>
              At {plot.speed} {plot.speedUnit} on a {plot.gradePercent}% grade, perception–reaction takes{" "}
              {plot.dReaction} {plot.lengthUnit} and braking {plot.dBraking} {plot.lengthUnit}, so the stopping
              sight distance is SSD = {plot.ssd} {plot.lengthUnit}.
              {plot.dsd != null ? ` The decision sight distance is ${plot.dsd} ${plot.lengthUnit}.` : ""}
              {plot.psd != null
                ? ` The passing sight distance is ${plot.psd} ${plot.lengthUnit} (d₁ {plot.psdParts?.d1} + d₂ {plot.psdParts?.d2} + d₃ {plot.psdParts?.d3} + d₄ {plot.psdParts?.d4} {plot.lengthUnit}).`
                : ""}
              {plot.provided != null
                ? ` The provided ${plot.provided} ${plot.lengthUnit} is ${plot.provided >= plot.ssd ? "adequate" : "short of the SSD"}.`
                : ""}
            </>
          ),
          node: (
            <SightDistanceDiagram
              speed={plot.speed}
              speedUnit={plot.speedUnit}
              lengthUnit={plot.lengthUnit}
              gradePercent={plot.gradePercent}
              dReaction={plot.dReaction}
              dBraking={plot.dBraking}
              ssd={plot.ssd}
              dsd={plot.dsd}
              psd={plot.psd}
              psdParts={plot.psdParts}
              provided={plot.provided}
            />
          ),
        },
        {
          id: "sight-distance-3d",
          title: "Sight distance — 3D view",
          group: "sight-distance",
          view: "3d",
          caption: (
            <>
              The same road as a strip: the driver, the object {plot.ssd} {plot.lengthUnit} ahead, and the
              provided-distance marker where one was supplied. The carriageway width (7.3 m, two lanes), the
              car (4.5 m) and the object block (1 m) are stated nominal — the module carries no carriageway
              width — and the road is drawn level; the grade reads off the 2D profile. Drag to orbit, or use
              Front / Iso / Top / Side.
            </>
          ),
          node: (
            <SightDistance3D
              speed={plot.speed}
              speedUnit={plot.speedUnit}
              lengthUnit={plot.lengthUnit}
              gradePercent={plot.gradePercent}
              dReaction={plot.dReaction}
              dBraking={plot.dBraking}
              ssd={plot.ssd}
              dsd={plot.dsd}
              psd={plot.psd}
              provided={plot.provided}
            />
          ),
        },
      ];

    case "traffic_waterfall":
      return [
        {
          id: "traffic-waterfall",
          title: "From AADT to daily ESALs",
          caption: (
            <>
              Only the heavy vehicles damage the pavement, only the design direction counts, only the design
              lane counts: the waterfall falls factor by factor to {plot.esalDay} ESALs/day in the design
              lane. Compounded at {plot.growthRatePct}%/year over {plot.designLife} years (growth factor{" "}
              {plot.growthFactor}) that is W18 = {plot.w18} ESALs. A funnel and a growth curve, not geometry:
              this figure has no 3D view.
            </>
          ),
          node: (
            <TrafficFunnel funnel={plot.funnel} esalDay={plot.esalDay} w18Millions={plot.w18Millions} />
          ),
        },
        {
          id: "traffic-growth",
          title: "Cumulative design traffic",
          caption: (
            <>
              Cumulative design traffic grows from 0 to {plot.w18Millions} × 10⁶ ESALs over {plot.designLife}{" "}
              years at {plot.growthRatePct}% growth per year — the same W18 the funnel ends at. A curve, not
              geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <TrafficGrowthChart
              growthCurve={plot.growthCurve}
              w18Millions={plot.w18Millions}
              designLife={plot.designLife}
              growthRatePct={plot.growthRatePct}
            />
          ),
        },
      ];

    case "pavement_layers":
      return [
        {
          id: "pavement-layers",
          title: "Flexible pavement — layers & structural number",
          group: "pavement-layers",
          view: "2d",
          caption: (
            <>
              The layers stack to {plot.layers.reduce((s, l) => s + l.thicknessMm, 0)} mm over a subgrade of
              M_r {plot.mrMpa} MPa, providing SN {plot.snProv} against a required {plot.snReq} (margin{" "}
              {plot.margin}
              {plot.utilisation != null ? `, utilisation ${plot.utilisation}` : ""}). Layer heights are to
              scale; each layer&apos;s structural-number contribution is marked on it.
            </>
          ),
          node: (
            <PavementLayersDiagram
              layers={plot.layers}
              snReq={plot.snReq}
              snProv={plot.snProv}
              margin={plot.margin}
              utilisation={plot.utilisation}
              mrMpa={plot.mrMpa}
            />
          ),
        },
        {
          id: "pavement-layers-3d",
          title: "Flexible pavement — 3D view",
          group: "pavement-layers",
          view: "3d",
          caption: (
            <>
              The same layer stack in 3D, 1 m × 1 m in plan (stated nominal — the module sizes thickness
              only); the subgrade block is 300 mm, stated nominal. SN {plot.snProv} against required{" "}
              {plot.snReq}. Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <PavementLayers3D layers={plot.layers} snReq={plot.snReq} snProv={plot.snProv} mrMpa={plot.mrMpa} />
          ),
        },
      ];

    case "rigid_slab":
      return [
        {
          id: "rigid-slab",
          title: "Rigid slab — Westergaard load positions",
          group: "rigid-slab",
          view: "2d",
          variantLabel: "Plan",
          caption: (
            <>
              A {plot.loadKn} kN wheel on a {plot.hMm} mm slab (l = {plot.lMm} mm, b = {plot.bMm} mm, a ={" "}
              {plot.aMm} mm): interior stress {plot.sigmaI} MPa, edge {plot.sigmaE} MPa, corner {plot.sigmaC}{" "}
              MPa. Governing is the {plot.governing} load at {plot.sigmaMax} MPa against f_r {plot.fR} MPa
              (utilisation {plot.utilisation}). The plan is 2l × 2l — the radius of relative stiffness is the
              slab&apos;s influence size, not a plan input. Corner stress is tension at the top of the slab;
              interior and edge at the bottom.
            </>
          ),
          node: (
            <RigidSlabDiagram
              hMm={plot.hMm}
              lMm={plot.lMm}
              bMm={plot.bMm}
              aMm={plot.aMm}
              loadKn={plot.loadKn}
              sigmaI={plot.sigmaI}
              sigmaE={plot.sigmaE}
              sigmaC={plot.sigmaC}
              sigmaMax={plot.sigmaMax}
              srI={plot.srI}
              srE={plot.srE}
              srC={plot.srC}
              fR={plot.fR}
              governing={plot.governing}
            />
          ),
        },
        {
          id: "rigid-slab-stress",
          title: "Load stresses vs flexural strength",
          group: "rigid-slab",
          view: "2d",
          variantLabel: "Stresses",
          caption: (
            <>
              The three Westergaard stresses against the flexural strength f_r = {plot.fR} MPa. A ratio above
              0.45 means a finite fatigue life, not an overstress — the check fails only above f_r.
            </>
          ),
          node: (
            <RigidStressBars
              sigmaI={plot.sigmaI}
              sigmaE={plot.sigmaE}
              sigmaC={plot.sigmaC}
              fR={plot.fR}
              governing={plot.governing}
            />
          ),
        },
        {
          id: "rigid-slab-3d",
          title: "Rigid slab — 3D view",
          group: "rigid-slab",
          view: "3d",
          caption: (
            <>
              The slab {2 * plot.lMm} × {2 * plot.lMm} mm in plan (2l) by {plot.hMm} mm thick, with the three
              wheel loads on it (contact radius a = {plot.aMm} mm, markers 60 mm high, stated nominal). The
              resisting radius b = {plot.bMm} mm reads off the 2D plan. Drag to orbit, or use Front / Iso /
              Top / Side.
            </>
          ),
          node: (
            <RigidSlab3D
              hMm={plot.hMm}
              lMm={plot.lMm}
              bMm={plot.bMm}
              aMm={plot.aMm}
              loadKn={plot.loadKn}
              sigmaI={plot.sigmaI}
              sigmaE={plot.sigmaE}
              sigmaC={plot.sigmaC}
              governing={plot.governing}
            />
          ),
        },
      ];

    case "highway_segment":
      return [
        {
          id: "highway-segment",
          title: "Highway segment — lanes, demand & LOS",
          group: "highway-segment",
          view: "2d",
          caption: (
            <>
              A {plot.facility} with {plot.numLanes} lanes at FFS {plot.ffs} mph: demand v_p {plot.vp} pc/h/ln
              against capacity {plot.capLane} pc/h/ln (v/c {plot.vcRatio}), density {plot.density} pc/mi/ln —
              LOS {plot.los}. The plan is drawn {plot.lengthM ?? "—"} m long (three mean spacings) with a car
              per {plot.spacingM ?? "—"} m spacing in each lane. Speed is held at FFS — near capacity the true
              density and LOS can be worse.
            </>
          ),
          node: (
            <HighwayPlan
              facility={plot.facility}
              numLanes={plot.numLanes}
              vp={plot.vp}
              capLane={plot.capLane}
              capTotal={plot.capTotal}
              vcRatio={plot.vcRatio}
              density={plot.density}
              los={plot.los}
              ffs={plot.ffs}
              spacingM={plot.spacingM}
              lengthM={plot.lengthM}
              laneWidthM={plot.laneWidthM}
            />
          ),
        },
        {
          id: "highway-segment-3d",
          title: "Highway segment — 3D view",
          group: "highway-segment",
          view: "3d",
          caption: (
            <>
              The road {plot.lengthM ?? "—"} m long (three mean spacings) with one car per{" "}
              {plot.spacingM ?? "—"} m in each lane; lanes {plot.laneWidthM} m (stated nominal — the module
              carries no lane width) and cars 4.5 m long, stated nominal. LOS {plot.los}, v/c {plot.vcRatio}.
              Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <Highway3D
              numLanes={plot.numLanes}
              vp={plot.vp}
              capLane={plot.capLane}
              density={plot.density}
              los={plot.los}
              ffs={plot.ffs}
              spacingM={plot.spacingM}
              lengthM={plot.lengthM}
              laneWidthM={plot.laneWidthM}
            />
          ),
        },
      ];

    case "signal_timing":
      return [
        {
          id: "signal-cycle",
          title: "One signal cycle",
          caption: (
            <>
              The practical cycle C = {plot.cycle} s (Webster optimum {plot.optimumCycle} s, lost time{" "}
              {plot.lostTime} s): greens split the cycle in proportion to the flow ratios. A timing diagram,
              not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <SignalCycleChart
              cycle={plot.cycle}
              optimumCycle={plot.optimumCycle}
              lostTime={plot.lostTime}
              phases={plot.phases}
              ped={plot.ped}
            />
          ),
        },
        {
          id: "signal-delay",
          title: "Webster average delay per approach",
          caption: (
            <>
              Average delay per vehicle by approach. Delay is defined only while a phase&apos;s degree of
              saturation stays below 1 — an oversaturated intersection carries no plot at all. A chart, not
              geometry: this figure has no 3D view.
            </>
          ),
          node: <SignalDelayBars phases={plot.phases} />,
        },
      ];

    case "mix_proportions":
      return [
        {
          id: "mix-proportions",
          title: "1 m³ of concrete — masses & volumes",
          group: "mix-proportions",
          view: "2d",
          caption: (
            <>
              One cubic metre: cement {plot.masses.cement}, water {plot.masses.water}, fine aggregate{" "}
              {plot.masses.fine}, coarse aggregate {plot.masses.coarse} kg/m³ (total {plot.totalMass} kg/m³),
              ratio 1 : {plot.ratioFine} : {plot.ratioCoarse}, target mean strength {plot.fCr} MPa, w/c{" "}
              {plot.wcRatio}. Heights are relative within each column — masses and volumes are different
              quantities.
            </>
          ),
          node: (
            <MixStacks
              masses={plot.masses}
              volumes={plot.volumes}
              totalMass={plot.totalMass}
              fCr={plot.fCr}
              wcRatio={plot.wcRatio}
              ratioFine={plot.ratioFine}
              ratioCoarse={plot.ratioCoarse}
            />
          ),
        },
        {
          id: "mix-proportions-3d",
          title: "Concrete mix — 3D view",
          group: "mix-proportions",
          view: "3d",
          caption: (
            <>
              Masses beside absolute volumes as 3D columns; plan 1 m × 1 m (stated nominal — the payload
              carries relative masses and volumes) and heights relative within each column. Drag to orbit, or
              use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <MixProportions3D
              masses={plot.masses}
              volumes={plot.volumes}
              totalMass={plot.totalMass}
              fCr={plot.fCr}
            />
          ),
        },
      ];

    case "slump_test":
      return [
        {
          id: "slump-test",
          title: "Slump — the cone drops",
          group: "slump-test",
          view: "2d",
          caption: (
            <>
              Measured slump {plot.measured} mm, reported {plot.reported} mm (nearest 10 mm) — consistence
              class {plot.classLabel}
              {plot.specified ? ` against a specified ${plot.specified}` : ""}. The cone is the standard
              BS EN 12350-2 mould (300 mm high, Ø100 top, Ø200 bottom); the subsided cone is drawn with the
              mould&apos;s radii — only its height is the measurement. A shear or collapse slump carries no
              plot at all.
            </>
          ),
          node: (
            <SlumpDiagram
              measured={plot.measured}
              reported={plot.reported}
              classLabel={plot.classLabel}
              classNo={plot.classNo}
              specified={plot.specified}
              classes={plot.classes}
            />
          ),
        },
        {
          id: "slump-test-3d",
          title: "Slump test — 3D view",
          group: "slump-test",
          view: "3d",
          caption: (
            <>
              The mould cone beside the subsided concrete, drawn with the mould&apos;s radii — only its height
              ({300 - plot.measured} mm) is the measurement. Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: <Slump3D measured={plot.measured} reported={plot.reported} classLabel={plot.classLabel} />,
        },
      ];

    case "tensile_test":
      return [
        {
          id: "tensile-coupon",
          title: "Tensile coupon — gauge length",
          group: "tensile-test",
          view: "2d",
          variantLabel: "Coupon",
          caption: (
            <>
              A {plot.shape === "round" ? `Ø${plot.diameterMm} mm round bar` : `${plot.widthMm} × ${plot.thicknessMm} mm flat`}{" "}
              (A = {plot.areaMm2} mm²) stretches from L₀ {plot.gaugeLengthMm} mm to {plot.finalLengthMm} mm
              after fracture — elongation {plot.elongationPct}%. Yield f_y {plot.fY} MPa, ultimate f_u{" "}
              {plot.fU} MPa (f_u/f_y {plot.fuFyRatio}).
            </>
          ),
          node: (
            <TensileCouponDiagram
              shape={plot.shape}
              diameterMm={plot.diameterMm}
              widthMm={plot.widthMm}
              thicknessMm={plot.thicknessMm}
              gaugeLengthMm={plot.gaugeLengthMm}
              finalLengthMm={plot.finalLengthMm}
              areaMm2={plot.areaMm2}
              fY={plot.fY}
              fU={plot.fU}
              elongationPct={plot.elongationPct}
              fuFyRatio={plot.fuFyRatio}
            />
          ),
        },
        {
          id: "tensile-stress-strain",
          title: "Elastic stress–strain",
          group: "tensile-test",
          view: "2d",
          variantLabel: "Stress–strain",
          caption: (
            <>
              The elastic readings on a line of slope E = {plot.E != null ? `${plot.E.toLocaleString()} MPa` : "—"}{" "}
              (least squares through the origin), stopping at yield f_y {plot.fY} MPa. The test measured no
              post-yield curve, so none is drawn — f_u {plot.fU} MPa is a level only. A chart, not geometry:
              this figure has no 3D view.
            </>
          ),
          node: (
            <TensileStressStrainChart elasticPoints={plot.elasticPoints} fY={plot.fY} fU={plot.fU} E={plot.E} />
          ),
        },
        {
          id: "tensile-coupon-3d",
          title: "Tensile coupon — 3D view",
          group: "tensile-test",
          view: "3d",
          caption: (
            <>
              The coupon at its gauge length ({plot.gaugeLengthMm} mm) and nominal section; the grips are not
              drawn (the module carries no grip geometry). Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <TensileCoupon3D
              shape={plot.shape}
              diameterMm={plot.diameterMm}
              widthMm={plot.widthMm}
              thicknessMm={plot.thicknessMm}
              gaugeLengthMm={plot.gaugeLengthMm}
              finalLengthMm={plot.finalLengthMm}
              fY={plot.fY}
              fU={plot.fU}
              elongationPct={plot.elongationPct}
            />
          ),
        },
      ];

    case "flexural_prism":
      return [
        {
          id: "flexural-prism",
          title: "Flexural prism — loading arrangement",
          group: "flexural-prism",
          view: "2d",
          variantLabel: "Prism",
          caption: (
            <>
              A {plot.widthMm} × {plot.depthMm} mm prism on a {plot.spanMm} mm span,{" "}
              {plot.loading === "centre_point" ? "centre-point" : "third-point"} loading: mean modulus of
              rupture f_rm {plot.fRm} MPa
              {plot.fRk != null ? `, characteristic f_rk ${plot.fRk} MPa` : ""}
              {plot.specified != null ? ` against a specified ${plot.specified} MPa` : ""}. The load markers
              show positions only — each specimen broke at a different load, so no single force is drawable.
            </>
          ),
          node: (
            <FlexuralPrismDiagram
              loading={plot.loading}
              spanMm={plot.spanMm}
              widthMm={plot.widthMm}
              depthMm={plot.depthMm}
              fRm={plot.fRm}
              fRk={plot.fRk}
              specified={plot.specified}
            />
          ),
        },
        {
          id: "flexural-specimens",
          title: "Modulus of rupture per specimen",
          group: "flexural-prism",
          view: "2d",
          variantLabel: "Specimens",
          caption: (
            <>
              Each specimen&apos;s failure load with its modulus of rupture; the characteristic value uses the
              fractile factor over the sample spread
              {plot.s != null ? ` (s = ${plot.s} MPa)` : ""}. A chart, not geometry: this figure has no 3D
              view.
            </>
          ),
          node: (
            <FlexuralSpecimenBars
              specimens={plot.specimens}
              fRm={plot.fRm}
              fRk={plot.fRk}
              specified={plot.specified}
            />
          ),
        },
        {
          id: "flexural-prism-3d",
          title: "Flexural prism — 3D view",
          group: "flexural-prism",
          view: "3d",
          caption: (
            <>
              The prism {plot.spanMm} × {plot.widthMm} × {plot.depthMm} mm at its own size; the red markers
              show load positions only (24 mm high, stated nominal — each specimen broke at a different load,
              so no single force is drawn). Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <FlexuralPrism3D
              loading={plot.loading}
              spanMm={plot.spanMm}
              widthMm={plot.widthMm}
              depthMm={plot.depthMm}
              fRm={plot.fRm}
              fRk={plot.fRk}
            />
          ),
        },
      ];

    case "earthwork_volumes":
      return [
        {
          id: "earthwork-segments",
          title: "Cut & fill volumes per segment",
          caption: (
            <>
              Cut and fill per segment in m³ — the prismoidal volume where a mid-section was supplied, else
              the end-area volume (labelled per segment). Net = cut − fill; positive means spoil, negative
              means borrow. Volumes, not a cross-section shape: this figure has no 3D view.
            </>
          ),
          node: <EarthworkSegmentBars segments={plot.segments} />,
        },
        {
          id: "earthwork-totals",
          title: "Totals — end-area vs prismoidal",
          caption: (
            <>
              End-area totals: cut {plot.cutEa} m³, fill {plot.fillEa} m³, net {plot.netEa} m³; prismoidal
              totals: cut {plot.cutPr} m³, fill {plot.fillPr} m³, net {plot.netPr} m³
              {plot.prismoidalPartial ? " (partial — some segments had no mid-section)" : ""}. Volumes, not
              a cross-section shape: this figure has no 3D view.
            </>
          ),
          node: (
            <EarthworkTotalsBars
              totals={{
                cutEa: plot.cutEa,
                fillEa: plot.fillEa,
                netEa: plot.netEa,
                cutPr: plot.cutPr,
                fillPr: plot.fillPr,
                netPr: plot.netPr,
                prismoidalPartial: plot.prismoidalPartial,
              }}
            />
          ),
        },
      ];

    case "linear_system":
      return [
        {
          id: "linear-system",
          title: "Two lines, one solution",
          caption: (
            <>
              {plot.det !== 0
                ? `The two lines cross at the solution x = ${plot.xSol}, y = ${plot.ySol} (determinant ${plot.det}).`
                : `Determinant ${plot.det} — the lines do not cross at a single point.`}{" "}
              Each line is drawn from the two points the engine computed at the plot window&apos;s edges. A
              graph, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <LinearSystemGraph
              lines={plot.lines}
              xSol={plot.xSol}
              ySol={plot.ySol}
              det={plot.det}
              xMin={plot.xMin}
              xMax={plot.xMax}
              yMin={plot.yMin}
              yMax={plot.yMax}
            />
          ),
        },
      ];

    case "pump_system": {
      const liftPhrase =
        plot.suctionStatic < 0
          ? `the pump sits ${-plot.suctionStatic} ${plot.lengthUnit} above it on suction lift`
          : plot.suctionStatic > 0
            ? `the pump sits ${plot.suctionStatic} ${plot.lengthUnit} below it (flooded suction)`
            : "the pump sits at the source level";
      return [
        {
          id: "pump-system",
          title: "Pump system elevation",
          group: "pump",
          view: "2d",
          caption: (
            <>
              The source surface is the datum: {liftPhrase} and delivers to a point {plot.HStatic}{" "}
              {plot.lengthUnit} above it. Duty {plot.Q} m³/s at {plot.V} m/s through {plot.D}{" "}
              {plot.H} {plot.lengthUnit}, shaft power {plot.PShaft} {plot.powerUnit}.{" "}
              {plot.NPSHr != null
                ? `NPSH available ${plot.NPSHa} ${plot.lengthUnit} against ${plot.NPSHr} ${plot.lengthUnit} required (margin ${plot.NPSHMargin} ${plot.lengthUnit}).`
                : `NPSH available ${plot.NPSHa} ${plot.lengthUnit} — no NPSH required was supplied, so no check was made.`}{" "}
              Only the elevations are to scale; horizontal distances are nominal.
            </>
          ),
          node: (
            <PumpDiagram
              Q={plot.Q}
              HStatic={plot.HStatic}
              HResidual={plot.HResidual}
              hf={plot.hf}
              hMinor={plot.hMinor}
              H={plot.H}
              V={plot.V}
              D={plot.D}
              L={plot.L}
              suctionStatic={plot.suctionStatic}
              hFSuction={plot.hFSuction}
              NPSHa={plot.NPSHa}
              NPSHr={plot.NPSHr}
              NPSHMargin={plot.NPSHMargin}
              PWater={plot.PWater}
              PShaft={plot.PShaft}
              efficiency={plot.efficiency}
              lengthUnit={plot.lengthUnit}
              powerUnit={plot.powerUnit}
            />
          ),
        },
        {
          id: "pump-system-3d",
          title: "Pump system — 3D view",
          group: "pump",
          view: "3d",
          caption: (
            <>
              The same system in 3D: source tank at datum 0, {liftPhrase}, delivery pipe rising to the
              delivery tank at {plot.HStatic} {plot.lengthUnit}. Elevations are to scale; the pipe radius is
              enlarged for legibility (the true pipe is {plot.D} {plot.lengthUnit} in diameter) and the
              horizontal runs are nominal. Drag to orbit, or use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <Pump3D
              Q={plot.Q}
              HStatic={plot.HStatic}
              HResidual={plot.HResidual}
              hf={plot.hf}
              hMinor={plot.hMinor}
              H={plot.H}
              V={plot.V}
              D={plot.D}
              L={plot.L}
              suctionStatic={plot.suctionStatic}
              hFSuction={plot.hFSuction}
              NPSHa={plot.NPSHa}
              NPSHr={plot.NPSHr}
              NPSHMargin={plot.NPSHMargin}
              PWater={plot.PWater}
              PShaft={plot.PShaft}
              efficiency={plot.efficiency}
              lengthUnit={plot.lengthUnit}
              powerUnit={plot.powerUnit}
            />
          ),
        },
        {
          id: "pump-head",
          title: "Total dynamic head — the head stack",
          caption: (
            <>
              H = {plot.H} {plot.lengthUnit}: static lift {plot.HStatic}, friction loss {plot.hf}, minor
              losses {plot.hMinor}, residual head {plot.HResidual} {plot.lengthUnit}. Water power{" "}
              {plot.PWater} {plot.powerUnit}, shaft power {plot.PShaft} {plot.powerUnit} at η ={" "}
              {plot.efficiency}. A stacked bar, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <PumpHeadBars
              HStatic={plot.HStatic}
              HResidual={plot.HResidual}
              hf={plot.hf}
              hMinor={plot.hMinor}
              H={plot.H}
              PWater={plot.PWater}
              PShaft={plot.PShaft}
              efficiency={plot.efficiency}
              lengthUnit={plot.lengthUnit}
              powerUnit={plot.powerUnit}
            />
          ),
        },
      ];
    }

    case "unit_hydrograph":
      return [
        {
          id: "unit-hydrograph",
          title: "Triangular unit hydrograph",
          caption: (
            <>
              {plot.rainfallMm} mm of rain less {plot.lossesMm} mm of losses leaves{" "}
              {plot.rainfallExcessMm} mm of excess, {plot.runoffVolumeM3.toLocaleString()} m³ of runoff over
              a {plot.baseTimeHr}-hour base — the triangle&apos;s area. The peak is Q_p = {plot.Qp}{" "}
              {plot.dischargeUnit} and the average flow half of it, {plot.Qavg} {plot.dischargeUnit}. The
              peak is drawn at mid-base: the module states the base and peak, not the time-to-peak, and the
              volume is the same wherever the peak sits. A hydrograph is a curve, not geometry: this figure
              has no 3D view.
            </>
          ),
          node: (
            <HydrographChart
              rainfallMm={plot.rainfallMm}
              lossesMm={plot.lossesMm}
              rainfallExcessMm={plot.rainfallExcessMm}
              areaKm2={plot.areaKm2}
              baseTimeHr={plot.baseTimeHr}
              peakTimeHr={plot.peakTimeHr}
              runoffVolumeM3={plot.runoffVolumeM3}
              Qp={plot.Qp}
              Qavg={plot.Qavg}
              dischargeUnit={plot.dischargeUnit}
            />
          ),
        },
      ];

    case "flood_frequency":
      return [
        {
          id: "flood-frequency",
          title: "Gumbel flood-frequency curve",
          caption: (
            <>
              The Gumbel fit (β = {plot.beta}, u = {plot.location} {plot.dischargeUnit}) to {plot.nYears}{" "}
              years of annual maxima (mean {plot.mean} {plot.dischargeUnit}) gives a {plot.returnPeriod}
              -year flood of {plot.QT} {plot.dischargeUnit}. The {plot.returnPeriod}-year value is an
              extrapolation from a {plot.nYears}-year record, and its uncertainty is large. A frequency
              curve, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <FloodFrequencyChart
              mean={plot.mean}
              stdDev={plot.stdDev}
              nYears={plot.nYears}
              returnPeriod={plot.returnPeriod}
              beta={plot.beta}
              location={plot.location}
              yT={plot.yT}
              QT={plot.QT}
              curve={plot.curve}
              dischargeUnit={plot.dischargeUnit}
            />
          ),
        },
      ];

    case "infiltration_balance":
      return [
        {
          id: "infiltration-balance",
          title: "Storm water balance",
          caption: (
            <>
              {plot.rainfallMm} mm of rain over {plot.durationHr} hours splits into {plot.runoffMm} mm of
              runoff and {plot.lossesMm} mm of losses — infiltration, interception and depression storage
              lumped together. The Φ-index, {plot.phiMmHr} mm/hr, is the steady loss rate those losses
              accumulate at: any hour raining harder than Φ contributes runoff, any hour at or below it
              contributes none. A balance bar, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <InfiltrationBalance
              rainfallMm={plot.rainfallMm}
              runoffMm={plot.runoffMm}
              lossesMm={plot.lossesMm}
              phiMmHr={plot.phiMmHr}
              durationHr={plot.durationHr}
            />
          ),
        },
      ];

    case "water_demand":
      return [
        {
          id: "water-demand-bars",
          title: "Demand ladder — average day to peak hour",
          caption: (
            <>
              Average day demand {plot.ADDm3d} {plot.demandUnit} (gross {plot.ADDGrossM3d}), peak day{" "}
              {plot.peakDayM3d}, peak hour {plot.peakHourM3d} {plot.demandUnit}. The peak hour is the design
              flow the pipes and pumps must carry. Scalar demands, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <WaterDemandBars
              ADD_m3d={plot.ADDm3d}
              ADDGrossM3d={plot.ADDGrossM3d}
              peakDayM3d={plot.peakDayM3d}
              peakHourM3d={plot.peakHourM3d}
              storageBalanceM3={plot.storageBalanceM3}
              fireM3={plot.fireM3}
              storageM3={plot.storageM3}
              storageDays={plot.storageDays}
              demandUnit={plot.demandUnit}
              volumeUnit={plot.volumeUnit}
            />
          ),
        },
        {
          id: "water-demand-storage",
          title: "Storage — balance plus fire reserve",
          caption: (
            <>
              Storage {plot.storageM3} {plot.volumeUnit}: balance storage {plot.storageBalanceM3}{" "}
              {plot.volumeUnit} ({plot.storageDays} days at the average demand) plus a fire reserve of{" "}
              {plot.fireM3} {plot.volumeUnit}. Storage covers the demand the supply cannot meet in the hour
              it is needed; the peak day and peak hour are flows, not volumes — they size pipes, not tanks.
              A stack, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <WaterDemandStorage
              ADD_m3d={plot.ADDm3d}
              ADDGrossM3d={plot.ADDGrossM3d}
              peakDayM3d={plot.peakDayM3d}
              peakHourM3d={plot.peakHourM3d}
              storageBalanceM3={plot.storageBalanceM3}
              fireM3={plot.fireM3}
              storageM3={plot.storageM3}
              storageDays={plot.storageDays}
              demandUnit={plot.demandUnit}
              volumeUnit={plot.volumeUnit}
            />
          ),
        },
      ];

    case "filter_beds":
      return [
        {
          id: "filter-beds",
          title: "Rapid-sand filter — bed plan",
          group: "filter-beds",
          view: "2d",
          caption: (
            <>
              {plot.nBeds} beds, each {plot.bedArea} m² ({plot.bedSideM} m square) — {plot.areaProvided} m²
              provided against {plot.totalArea} m² required. Flow {plot.Qm3h} m³/h runs at{" "}
              {plot.vActual} m/day against a design rate of {plot.filtrationRate} m/day
              {plot.vOneOut != null
                ? `; with one bed out the rest run at ${plot.vOneOut} m/day${plot.vOneOut > plot.filtrationRate ? ", above the design rate" : ""}.`
                : "; with a single bed there is no bed to take out of service."}{" "}
              Beds are drawn square — the module sizes area only, not shape.
            </>
          ),
          node: (
            <FilterBedsPlan
              nBeds={plot.nBeds}
              bedArea={plot.bedArea}
              bedSideM={plot.bedSideM}
              totalArea={plot.totalArea}
              areaProvided={plot.areaProvided}
              filtrationRate={plot.filtrationRate}
              vActual={plot.vActual}
              vOneOut={plot.vOneOut}
              Qm3h={plot.Qm3h}
              backwashM3Day={plot.backwashM3Day}
              backwashPct={plot.backwashPct}
            />
          ),
        },
        {
          id: "filter-beds-3d",
          title: "Rapid-sand filter — 3D view",
          group: "filter-beds",
          view: "3d",
          caption: (
            <>
              The same beds as square blocks. The block height is nominal (1 m — the module carries no
              media depth) and the square shape is schematic (the module sizes area only). Drag to orbit, or
              use Front / Iso / Top / Side.
            </>
          ),
          node: (
            <FilterBeds3D
              nBeds={plot.nBeds}
              bedArea={plot.bedArea}
              bedSideM={plot.bedSideM}
              totalArea={plot.totalArea}
              areaProvided={plot.areaProvided}
              filtrationRate={plot.filtrationRate}
              vActual={plot.vActual}
              vOneOut={plot.vOneOut}
              Qm3h={plot.Qm3h}
              backwashM3Day={plot.backwashM3Day}
              backwashPct={plot.backwashPct}
            />
          ),
        },
      ];

    case "disinfection_ct":
      return [
        {
          id: "disinfection-ct",
          title: "CT accumulation — dose × contact time",
          caption: (
            <>
              Dose {plot.dose} mg/L over {plot.contactTimeMin} minutes accumulates CT = {plot.ct}{" "}
              mg·min/L against a required {plot.ctRequired} mg·min/L — margin {plot.ctMargin},
              utilisation {plot.utilisation}. The required CT is reached at {plot.tRequiredMin ?? "—"}{" "}
              minutes. An accumulation line, not geometry: this figure has no 3D view.
            </>
          ),
          node: (
            <DisinfectionCtChart
              dose={plot.dose}
              demand={plot.demand}
              residual={plot.residual}
              contactTimeMin={plot.contactTimeMin}
              ct={plot.ct}
              ctRequired={plot.ctRequired}
              ctMargin={plot.ctMargin}
              utilisation={plot.utilisation}
              dailyKg={plot.dailyKg}
              flowM3Day={plot.flowM3Day}
              tRequiredMin={plot.tRequiredMin}
              curve={plot.curve}
            />
          ),
        },
        {
          id: "disinfection-dose",
          title: "Dose stack — demand plus residual",
          caption: (
            <>
              Dose = demand + residual = {plot.demand} + {plot.residual} = {plot.dose} mg/L. At{" "}
              {plot.flowM3Day} m³/day that is {plot.dailyKg} kg of chlorine a day. The demand is consumed
              by the water; only the residual does the disinfecting. A stack, not geometry: this figure has
              no 3D view.
            </>
          ),
          node: (
            <DisinfectionDoseBars
              dose={plot.dose}
              demand={plot.demand}
              residual={plot.residual}
              dailyKg={plot.dailyKg}
              flowM3Day={plot.flowM3Day}
            />
          ),
        },
      ];
  }
}
