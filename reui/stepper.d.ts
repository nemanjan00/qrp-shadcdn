/** Stepper — numbered steps with the active step's content (ReUI, MIT, Keenthemes). */

import type { Renderable } from "@nemanjan00/qrp";
import type { BindTuple, Controllable, MaybeThunk, QsComponent } from "../index.js";

export type StepperOrientation = "horizontal" | "vertical";
export type StepState = "active" | "completed" | "inactive";

/** Indicator content per state: a node or a list of nodes (cloned per step), a string, or a factory. */
export type StepIndicator = Renderable | Renderable[] | (() => Renderable);

export interface StepIndicators {
	active?: StepIndicator;
	completed?: StepIndicator;
	inactive?: StepIndicator;
	loading?: StepIndicator;
}

export interface StepperProps {
	/** Active step (1-based): a number, thunk, or `[state, key]` tuple. */
	value?: Controllable<number>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	/** Initial step when uncontrolled. Default 1. */
	defaultValue?: number;
	/** Called on every choice, the current step included (as ReUI does). */
	onValueChange?: (value: number) => void;
	orientation?: StepperOrientation;
	indicators?: StepIndicators;
}

export interface StepperItemProps {
	step: number;
	completed?: MaybeThunk<boolean>;
	disabled?: boolean | (() => boolean);
	/** Show the `loading` indicator while this step is active. */
	loading?: MaybeThunk<boolean>;
}

export interface StepperTriggerProps {
	/** Overrides the roving tabindex (0 on the active step, -1 elsewhere). */
	tabIndex?: MaybeThunk<number | undefined>;
	/** Render another component instead of a <button>; it gets the trigger's props and children. */
	render?: (props: Record<string, any>, ...children: Renderable[]) => HTMLElement;
	as?: string;
	/** Replaces the derived `stepper-tab-<step>` id. */
	id?: MaybeThunk<string>;
	/** Replaces the derived `stepper-panel-<step>` reference. */
	"aria-controls"?: MaybeThunk<string | undefined>;
}

export interface StepperContentProps {
	/** The step this content belongs to. */
	value: number;
	/** Keep it in the DOM (hidden) while its step is inactive. */
	forceMount?: boolean;
}

export interface StepperValue {
	orientation: StepperOrientation;
	indicators: StepIndicators;
	activeStep(): number;
	setActiveStep(step: number): void;
	stepsCount(): number;
}

export interface StepItemValue {
	step: number;
	isDisabled: boolean;
	state(): StepState;
	isLoading(): boolean;
}

export const Stepper: QsComponent<StepperProps>;
export const StepperNav: QsComponent<{}, HTMLElement>;
export const StepperItem: QsComponent<StepperItemProps>;
export const StepperTrigger: QsComponent<StepperTriggerProps>;
export const StepperIndicator: QsComponent;
export const StepperSeparator: QsComponent;
export const StepperTitle: QsComponent<{}, HTMLHeadingElement>;
export const StepperDescription: QsComponent;
export const StepperPanel: QsComponent;
export const StepperContent: QsComponent<StepperContentProps>;
/** The enclosing Stepper, read reactively (inside an effect), or null. */
export function useStepper(node: Node): StepperValue | null;
/** The enclosing StepperItem, read reactively (inside an effect), or null. */
export function useStepItem(node: Node): StepItemValue | null;
