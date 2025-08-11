import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";

export type KPIStatProps = {
  label: string;
  value: string | number;
  change?: string;
  className?: string;
};

export function KPIStat({ label, value, change, className }: KPIStatProps) {
  return (
    <Card className={cn(className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {change && <div className="text-xs text-muted-foreground">{change}</div>}
      </CardContent>
    </Card>
  );
}

export type TrendLineChartProps = {
  data: Array<{ name: string; value: number }>;
  stroke?: string;
  height?: number;
  className?: string;
};

export function TrendLineChart({ data, stroke = "hsl(var(--primary))", height = 220, className }: TrendLineChartProps) {
  return (
    <Card className={cn(className)}>
      <CardContent className="pt-6">
        <div style={{ width: "100%", height }}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke={stroke} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
