import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace"
import { DatabaseIcon, FlaskConicalIcon, CircleDashedIcon } from "lucide-react"

const MODELS = [
  { name: "stg_orders", rows: "1.2M rows" },
  { name: "stg_customers", rows: "84K rows" },
  { name: "int_order_items", rows: "3.4M rows" },
  { name: "fct_revenue", rows: "1.1M rows" },
]

const DUPLICATES = [
  { orderId: "ord_8821340", copies: 2 },
  { orderId: "ord_8823004", copies: 3 },
]

// The skipped model stays listed as pending, so the run shows which report is
// stale.
export function Pattern() {
  return (
    <div className="w-full max-w-md text-sm">
      <Trace>
        <TraceCollapsible>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceIcon>
                <DatabaseIcon
                />
              </TraceIcon>
              <TraceTitle>Built {MODELS.length} models</TraceTitle>
              <TraceDescription>1m 24s</TraceDescription>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <Trace>
              {MODELS.map((model) => (
                <TraceLine key={model.name}>
                  <TraceTitle>{model.name}</TraceTitle>
                  <TraceDescription>{model.rows}</TraceDescription>
                </TraceLine>
              ))}
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <TraceCollapsible defaultOpen>
          <TraceCollapsibleTrigger>
            <TraceLine status="error">
              <TraceIcon>
                <FlaskConicalIcon
                />
              </TraceIcon>
              <TraceTitle>Unique test failed on fct_revenue</TraceTitle>
              <TraceDescription>
                {DUPLICATES.length} duplicates
              </TraceDescription>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            {/* A borderless Card is the outer frame; the table sits flush in it. */}
            <Card className="p-0">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="h-8">order_id</TableHead>
                      <TableHead className="h-8 text-right">Copies</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {DUPLICATES.map((row) => (
                      <TableRow key={row.orderId}>
                        <TableCell className="py-1.5">
                          <code className="text-xs">{row.orderId}</code>
                        </TableCell>
                        <TableCell className="py-1.5 text-right">
                          {row.copies}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <TraceLine status="pending">
          <TraceIcon>
            <CircleDashedIcon
            />
          </TraceIcon>
          <TraceTitle>Skipped dim_customer_ltv</TraceTitle>
          <TraceDescription>upstream failed</TraceDescription>
        </TraceLine>
      </Trace>
    </div>
  )
}