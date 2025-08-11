import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/forms/DatePicker";

export default function Calendar() {
  return (
    <>
      <Seo title="Calendar | DealHaven CRM" description="Schedule showings and appointments with reminders and calendar sync." canonicalPath="/app/calendar" />
      <h1 className="text-2xl font-bold mb-4">Calendar</h1>
      <Card>
        <CardHeader>
          <CardTitle>Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">View upcoming showings, tasks and events. Sync with Google/Outlook.</p>
          <div>
            <p className="text-sm mb-2">Quick date picker</p>
            <DatePicker />
          </div>
        </CardContent>
      </Card>
    </>
  );
}
