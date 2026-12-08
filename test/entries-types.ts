// Every per-primitive ReUI entry resolves through package.json `exports`
// to its own declarations (`npm run typecheck`). Generated list: one per
// `./reui/<name>` export.

import * as reuiAlert from "@nemanjan00/qrp-shadcdn/reui/alert";
import * as reuiAutocomplete from "@nemanjan00/qrp-shadcdn/reui/autocomplete";
import * as reuiBadge from "@nemanjan00/qrp-shadcdn/reui/badge";
import * as reuiCascader from "@nemanjan00/qrp-shadcdn/reui/cascader";
import * as reuiCodeBlock from "@nemanjan00/qrp-shadcdn/reui/code-block";
import * as reuiColorPicker from "@nemanjan00/qrp-shadcdn/reui/color-picker";
import * as reuiDataGrid from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import * as reuiDataGridCellSelection from "@nemanjan00/qrp-shadcdn/reui/data-grid-cell-selection";
import * as reuiDateSelector from "@nemanjan00/qrp-shadcdn/reui/date-selector";
import * as reuiEmojiPicker from "@nemanjan00/qrp-shadcdn/reui/emoji-picker";
import * as reuiEventCalendar from "@nemanjan00/qrp-shadcdn/reui/event-calendar";
import * as reuiFileType from "@nemanjan00/qrp-shadcdn/reui/file-type";
import * as reuiFilters from "@nemanjan00/qrp-shadcdn/reui/filters";
import * as reuiFrame from "@nemanjan00/qrp-shadcdn/reui/frame";
import * as reuiGantt from "@nemanjan00/qrp-shadcdn/reui/gantt";
import * as reuiIconStack from "@nemanjan00/qrp-shadcdn/reui/icon-stack";
import * as reuiIconTile from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import * as reuiKanban from "@nemanjan00/qrp-shadcdn/reui/kanban";
import * as reuiNumberField from "@nemanjan00/qrp-shadcdn/reui/number-field";
import * as reuiPhoneInput from "@nemanjan00/qrp-shadcdn/reui/phone-input";
import * as reuiRating from "@nemanjan00/qrp-shadcdn/reui/rating";
import * as reuiScrollspy from "@nemanjan00/qrp-shadcdn/reui/scrollspy";
import * as reuiSignaturePad from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
import * as reuiSortable from "@nemanjan00/qrp-shadcdn/reui/sortable";
import * as reuiStepper from "@nemanjan00/qrp-shadcdn/reui/stepper";
import * as reuiTimePicker from "@nemanjan00/qrp-shadcdn/reui/time-picker";
import * as reuiTimeline from "@nemanjan00/qrp-shadcdn/reui/timeline";
import * as reuiTree from "@nemanjan00/qrp-shadcdn/reui/tree";
import * as reuiAggregate from "@nemanjan00/qrp-shadcdn/reui";
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import type { RatingProps } from "@nemanjan00/qrp-shadcdn/reui/rating";

// The per-primitive entries export the same values as the aggregate one.
const props: RatingProps = { value: 3, maxRating: 5 };
const rating: HTMLElement = Rating(props);
const sameRating: typeof reuiAggregate.Rating = Rating;
const sameBadge: typeof reuiAggregate.Badge = Badge;

export const entries = [reuiAlert, reuiAutocomplete, reuiBadge, reuiCascader, reuiCodeBlock, reuiColorPicker, reuiDataGrid, reuiDataGridCellSelection, reuiDateSelector, reuiEmojiPicker, reuiEventCalendar, reuiFileType, reuiFilters, reuiFrame, reuiGantt, reuiIconStack, reuiIconTile, reuiKanban, reuiNumberField, reuiPhoneInput, reuiRating, reuiScrollspy, reuiSignaturePad, reuiSortable, reuiStepper, reuiTimePicker, reuiTimeline, reuiTree];
export { rating, sameRating, sameBadge };
