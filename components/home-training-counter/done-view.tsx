import { Button } from "@/components/ui/button";
import { formatDuration, getTotalDurationMs, type CounterSettings } from "@/lib/counter";

export function DoneView({ settings, onBack }: { settings: CounterSettings; onBack: () => void }) {
  const totalCounts = settings.totalSets * settings.countsPerSet;
  const summary = [
    { value: String(settings.totalSets), label: "세트" },
    { value: String(totalCounts), label: "카운트" },
    { value: formatDuration(getTotalDurationMs(settings)), label: "소요 시간" },
  ];
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
        <h2 className="text-5xl font-bold tracking-tight">수고하셨습니다</h2>
        <p className="text-sm text-muted-foreground">
          {settings.totalSets}세트, 총 {totalCounts}카운트를 마쳤습니다.
        </p>
        <dl className="mt-2 grid w-full grid-cols-3 gap-2">
          {summary.map((item) => (
            <div key={item.label} className="flex flex-col-reverse rounded-lg border px-2 py-2.5">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="text-xl font-semibold">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="sticky bottom-0 bg-background py-3">
        <Button size="lg" className="h-11 w-full" onClick={onBack}>
          설정으로 돌아가기
        </Button>
      </div>
    </div>
  );
}
