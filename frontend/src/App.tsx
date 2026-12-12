import { Ticket } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function App() {
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Ticket className="h-6 w-6" />
          </div>
          <div className="flex justify-center">
            <Badge variant="secondary">MERN + TypeScript + shadcn/ui</Badge>
          </div>
          <CardTitle className="text-2xl">Event Ticket Booking System</CardTitle>
          <CardDescription>
            Workspace initialized with Express, MongoDB, Vite, React, Tailwind CSS, and shadcn/ui.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button type="button" variant="default">
            Ready for TDD Development
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

export default App;
