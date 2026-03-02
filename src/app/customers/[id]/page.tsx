'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedLayout } from '@/components/ProtectedLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Calendar,
  Tag,
  FileText,
  Plus,
  Trash2,
  CheckCircle,
  Clock,
  User,
  Edit,
} from 'lucide-react';
import { toast } from 'sonner';
import { Customer, Interaction, ActivityLog } from '@/types';
import { formatDate, formatDateTime, getInitials, getDaysUntilFollowUp } from '@/lib/utils-client';

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Add interaction form
  const [showInteractionForm, setShowInteractionForm] = useState(false);
  const [interactionForm, setInteractionForm] = useState({
    type: 'email' as const,
    date: new Date().toISOString().split('T')[0],
    notes: '',
    followUpDate: '',
  });

  useEffect(() => {
    fetchCustomer();
  }, [params.id]);

  const fetchCustomer = async () => {
    try {
      const res = await fetch(`/api/customers/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setCustomer(data);
        setInteractions(data.interactions || []);
        setActivityLogs(data.activityLogs || []);
      } else {
        toast.error('Customer not found');
        router.push('/customers');
      }
    } catch {
      toast.error('Failed to load customer');
    } finally {
      setLoading(false);
    }
  };

  const addInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: params.id,
          ...interactionForm,
          followUpDate: interactionForm.followUpDate || null,
        }),
      });

      if (res.ok) {
        const newInteraction = await res.json();
        setInteractions([newInteraction, ...interactions]);
        setShowInteractionForm(false);
        setInteractionForm({
          type: 'email',
          date: new Date().toISOString().split('T')[0],
          notes: '',
          followUpDate: '',
        });
        toast.success('Interaction added');
      }
    } catch {
      toast.error('Failed to add interaction');
    }
  };

  const completeFollowUp = async (id: string) => {
    try {
      const res = await fetch(`/api/interactions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ followUpCompleted: true }),
      });

      if (res.ok) {
        setInteractions(interactions.map(i =>
          i._id === id ? { ...i, followUpCompleted: true } : i
        ));
        toast.success('Follow-up marked as complete');
      }
    } catch {
      toast.error('Failed to update');
    }
  };

  const deleteInteraction = async (id: string) => {
    if (!confirm('Delete this interaction?')) return;
    try {
      const res = await fetch(`/api/interactions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setInteractions(interactions.filter(i => i._id !== id));
        toast.success('Interaction deleted');
      }
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (loading) {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-zinc-400">Loading...</div>
        </div>
      </ProtectedLayout>
    );
  }

  if (!customer) return null;

  return (
    <ProtectedLayout>
      <div className="bg-zinc-950 p-6 min-h-screen">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <Button
              variant="ghost"
              onClick={() => router.push('/customers')}
              className="text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </div>

          {/* Profile Card */}
          <Card className="border-zinc-800 bg-zinc-900 mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-6">
                {/* Avatar */}
                <div className="h-24 w-24 rounded-full bg-violet-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
                  {getInitials(customer.name)}
                </div>

                {/* Info */}
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-white mb-2">{customer.name}</h1>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {customer.email && (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Mail className="h-4 w-4" />
                        <span>{customer.email}</span>
                      </div>
                    )}
                    {customer.phone && (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Phone className="h-4 w-4" />
                        <span>{customer.phone}</span>
                      </div>
                    )}
                    {customer.address && (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <MapPin className="h-4 w-4" />
                        <span>{customer.address}</span>
                      </div>
                    )}
                    {customer.occupation && (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Briefcase className="h-4 w-4" />
                        <span>{customer.occupation}</span>
                      </div>
                    )}
                    {customer.age > 0 && (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <User className="h-4 w-4" />
                        <span>{customer.age} years old</span>
                      </div>
                    )}
                    {customer.dateOfBirth && (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Calendar className="h-4 w-4" />
                        <span>Born {formatDate(customer.dateOfBirth)}</span>
                      </div>
                    )}
                  </div>

                  {/* Tags */}
                  {(customer.tags || []).length > 0 && (
                    <div className="flex items-center gap-2 mt-3">
                      <Tag className="h-4 w-4 text-zinc-500" />
                      <div className="flex flex-wrap gap-1">
                        {customer.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="bg-violet-600/20 text-violet-300">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Notes */}
                  {customer.notes && (
                    <div className="mt-3 p-3 bg-zinc-800 rounded-lg">
                      <div className="flex items-center gap-2 text-zinc-500 text-sm mb-1">
                        <FileText className="h-4 w-4" />
                        Notes
                      </div>
                      <p className="text-zinc-300 text-sm">{customer.notes}</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Tabs defaultValue="interactions" className="space-y-4">
            <TabsList className="bg-zinc-900 border border-zinc-800">
              <TabsTrigger value="interactions" className="data-[state=active]:bg-violet-600">
                Interactions ({interactions.length})
              </TabsTrigger>
              <TabsTrigger value="activity" className="data-[state=active]:bg-violet-600">
                Activity Log
              </TabsTrigger>
            </TabsList>

            {/* Interactions Tab */}
            <TabsContent value="interactions">
              <Card className="border-zinc-800 bg-zinc-900">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-white">Interactions</CardTitle>
                  <Button
                    size="sm"
                    onClick={() => setShowInteractionForm(!showInteractionForm)}
                    className="bg-violet-600 hover:bg-violet-700"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add
                  </Button>
                </CardHeader>
                <CardContent>
                  {/* Add Interaction Form */}
                  {showInteractionForm && (
                    <form onSubmit={addInteraction} className="mb-4 p-4 bg-zinc-800 rounded-lg space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <Label className="text-zinc-300 text-sm">Type</Label>
                          <Select value={interactionForm.type} onValueChange={(v) => setInteractionForm({ ...interactionForm, type: v as typeof interactionForm.type })}>
                            <SelectTrigger className="mt-1 border-zinc-700 bg-zinc-800 text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-zinc-800 border-zinc-700">
                              <SelectItem value="email">Email</SelectItem>
                              <SelectItem value="phone">Phone</SelectItem>
                              <SelectItem value="in-person">In-Person</SelectItem>
                              <SelectItem value="video">Video</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-zinc-300 text-sm">Date</Label>
                          <Input
                            type="date"
                            value={interactionForm.date}
                            onChange={(e) => setInteractionForm({ ...interactionForm, date: e.target.value })}
                            className="mt-1 border-zinc-700 bg-zinc-800 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-zinc-300 text-sm">Follow-up Date</Label>
                          <Input
                            type="date"
                            value={interactionForm.followUpDate}
                            onChange={(e) => setInteractionForm({ ...interactionForm, followUpDate: e.target.value })}
                            className="mt-1 border-zinc-700 bg-zinc-800 text-white"
                          />
                        </div>
                      </div>
                      <Textarea
                        placeholder="Interaction notes..."
                        value={interactionForm.notes}
                        onChange={(e) => setInteractionForm({ ...interactionForm, notes: e.target.value })}
                        className="border-zinc-700 bg-zinc-800 text-white"
                        rows={2}
                      />
                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowInteractionForm(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" size="sm" className="bg-violet-600 hover:bg-violet-700">
                          Save
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Interactions List */}
                  <ScrollArea className="h-[400px]">
                    {interactions.length === 0 ? (
                      <p className="text-zinc-500 text-center py-8">No interactions yet</p>
                    ) : (
                      <div className="space-y-3">
                        {interactions.map((interaction) => {
                          const daysUntil = getDaysUntilFollowUp(interaction.followUpDate);
                          return (
                            <div
                              key={interaction._id}
                              className="p-3 bg-zinc-800 rounded-lg border border-zinc-700"
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Badge variant="outline" className="border-zinc-600 text-zinc-300">
                                      {interaction.type}
                                    </Badge>
                                    <span className="text-zinc-500 text-sm">{formatDate(interaction.date)}</span>
                                    {interaction.followUpDate && !interaction.followUpCompleted && (
                                      <Badge className={`${daysUntil && daysUntil <= 3 ? 'bg-red-600' : 'bg-yellow-600'}`}>
                                        <Clock className="h-3 w-3 mr-1" />
                                        {formatDate(interaction.followUpDate)}
                                      </Badge>
                                    )}
                                    {interaction.followUpCompleted && (
                                      <Badge className="bg-green-600">
                                        <CheckCircle className="h-3 w-3 mr-1" />
                                        Completed
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-zinc-300 text-sm">{interaction.notes || 'No notes'}</p>
                                </div>
                                <div className="flex gap-1">
                                  {interaction.followUpDate && !interaction.followUpCompleted && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => completeFollowUp(interaction._id)}
                                      className="text-green-400 hover:text-green-300"
                                    >
                                      <CheckCircle className="h-4 w-4" />
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => deleteInteraction(interaction._id)}
                                    className="text-red-400 hover:text-red-300"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Activity Log Tab */}
            <TabsContent value="activity">
              <Card className="border-zinc-800 bg-zinc-900">
                <CardHeader>
                  <CardTitle className="text-white">Activity Log</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[400px]">
                    {activityLogs.length === 0 ? (
                      <p className="text-zinc-500 text-center py-8">No activity yet</p>
                    ) : (
                      <div className="space-y-2">
                        {activityLogs.map((log) => (
                          <div key={log._id} className="flex items-start gap-3 p-2">
                            <div className={`h-2 w-2 mt-2 rounded-full ${
                              log.action === 'create' ? 'bg-green-500' :
                              log.action === 'update' ? 'bg-blue-500' : 'bg-red-500'
                            }`} />
                            <div className="flex-1">
                              <p className="text-zinc-300 text-sm">{log.details}</p>
                              <p className="text-zinc-500 text-xs">
                                by {log.username} • {formatDateTime(log.createdAt)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </ProtectedLayout>
  );
}