'use client';

import { useState, useEffect } from 'react';
import { ProtectedLayout } from '@/components/ProtectedLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, Pencil, Trash2, Eye, Calendar, X } from 'lucide-react';
import { toast } from 'sonner';
import { Customer } from '@/types';
import { formatDate, getInitials } from '@/lib/utils-client';
import Link from 'next/link';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [tagsFilter, setTagsFilter] = useState('');
  const [inactiveMonths, setInactiveMonths] = useState('all');

  // Add/Edit dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    gender: '' as 'male' | 'female' | 'other' | '',
    occupation: '',
    dateOfBirth: '',
    tags: '',
    notes: '',
  });

  useEffect(() => {
    fetchCustomers();
  }, [search, genderFilter, minAge, maxAge, tagsFilter, inactiveMonths]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (genderFilter) params.set('gender', genderFilter);
      if (minAge) params.set('minAge', minAge);
      if (maxAge) params.set('maxAge', maxAge);
      if (tagsFilter) params.set('tags', tagsFilter);
      if (inactiveMonths) params.set('inactiveMonths', inactiveMonths);

      const res = await fetch(`/api/customers?${params.toString()}`);
      const data = await res.json();
      setCustomers(Array.isArray(data) ? data : []);
    } catch {
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  const openAddDialog = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      address: '',
      gender: '',
      occupation: '',
      dateOfBirth: '',
      tags: '',
      notes: '',
    });
    setDialogOpen(true);
  };

  const openEditDialog = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      gender: customer.gender,
      occupation: customer.occupation,
      dateOfBirth: customer.dateOfBirth || '',
      tags: (customer.tags || []).join(', '),
      notes: customer.notes,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      ...formData,
      tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
    };

    try {
      const url = editingCustomer
        ? `/api/customers/${editingCustomer._id}`
        : '/api/customers';
      const method = editingCustomer ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(editingCustomer ? 'Customer updated' : 'Customer created');
        setDialogOpen(false);
        fetchCustomers();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to save');
      }
    } catch {
      toast.error('Failed to save customer');
    }
  };

  const deleteCustomer = async (id: string) => {
    if (!confirm('Are you sure you want to delete this customer?')) return;

    try {
      const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Customer deleted');
        fetchCustomers();
      }
    } catch {
      toast.error('Failed to delete customer');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setGenderFilter('');
    setMinAge('');
    setMaxAge('');
    setTagsFilter('');
    setInactiveMonths('');
  };

  const hasFilters = search || genderFilter || minAge || maxAge || tagsFilter || inactiveMonths;

  return (
    <ProtectedLayout>
      <div className="bg-zinc-950 p-6 min-h-screen">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-white">Customers</h1>
            <Button onClick={openAddDialog} className="bg-violet-600 hover:bg-violet-700">
              <Plus className="mr-2 h-4 w-4" />
              Add Customer
            </Button>
          </div>

          {/* Filters */}
          <Card className="mb-6 border-zinc-800 bg-zinc-900">
            <CardHeader>
              <CardTitle className="text-white text-sm flex items-center justify-between">
                Filters
                {hasFilters && (
                  <Button size="sm" variant="ghost" onClick={clearFilters} className="text-zinc-400">
                    <X className="h-4 w-4 mr-1" />
                    Clear
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <Input
                    placeholder="Search..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 border-zinc-700 bg-zinc-800 text-white"
                  />
                </div>
                <Select value={genderFilter} onValueChange={setGenderFilter}>
                  <SelectTrigger className="border-zinc-700 bg-zinc-800 text-white">
                    <SelectValue placeholder="Gender" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700">
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  placeholder="Min Age"
                  value={minAge}
                  onChange={(e) => setMinAge(e.target.value)}
                  className="border-zinc-700 bg-zinc-800 text-white"
                />
                <Input
                  type="number"
                  placeholder="Max Age"
                  value={maxAge}
                  onChange={(e) => setMaxAge(e.target.value)}
                  className="border-zinc-700 bg-zinc-800 text-white"
                />
                <Input
                  placeholder="Tags (comma sep)"
                  value={tagsFilter}
                  onChange={(e) => setTagsFilter(e.target.value)}
                  className="border-zinc-700 bg-zinc-800 text-white"
                />
                <Select value={inactiveMonths} onValueChange={setInactiveMonths}>
                  <SelectTrigger className="border-zinc-700 bg-zinc-800 text-white">
                    <SelectValue placeholder="Inactive" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700">
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="1">1+ months</SelectItem>
                    <SelectItem value="3">3+ months</SelectItem>
                    <SelectItem value="6">6+ months</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Customers Table */}
          <Card className="border-zinc-800 bg-zinc-900">
            <CardContent className="p-0">
              {loading ? (
                <p className="p-8 text-center text-zinc-400">Loading...</p>
              ) : customers.length === 0 ? (
                <p className="p-8 text-center text-zinc-400">No customers found</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-zinc-800 hover:bg-zinc-800/50">
                        <TableHead className="text-zinc-400">Name</TableHead>
                        <TableHead className="text-zinc-400">Email</TableHead>
                        <TableHead className="text-zinc-400">Phone</TableHead>
                        <TableHead className="text-zinc-400">Age</TableHead>
                        <TableHead className="text-zinc-400">Tags</TableHead>
                        <TableHead className="text-zinc-400">Last Contact</TableHead>
                        <TableHead className="text-right text-zinc-400">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {customers.map((customer) => (
                        <TableRow key={customer._id} className="border-zinc-800 hover:bg-zinc-800/50">
                          <TableCell className="font-medium text-white">
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-full bg-violet-600 flex items-center justify-center text-white text-xs font-medium">
                                {getInitials(customer.name)}
                              </div>
                              {customer.name}
                            </div>
                          </TableCell>
                          <TableCell className="text-zinc-300">{customer.email || '-'}</TableCell>
                          <TableCell className="text-zinc-300">{customer.phone || '-'}</TableCell>
                          <TableCell className="text-zinc-300">{customer.age || '-'}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {(customer.tags || []).slice(0, 2).map((tag) => (
                                <Badge key={tag} variant="secondary" className="bg-zinc-700 text-zinc-300">
                                  {tag}
                                </Badge>
                              ))}
                              {(customer.tags || []).length > 2 && (
                                <Badge variant="secondary" className="bg-zinc-700 text-zinc-300">
                                  +{(customer.tags || []).length - 2}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-zinc-300">
                            {customer.lastContactDate ? formatDate(customer.lastContactDate) : 'Never'}
                          </TableCell>
                          <TableCell className="flex justify-end gap-2">
                            <Link href={`/customers/${customer._id}`}>
                              <Button size="sm" variant="ghost" className="text-zinc-400 hover:text-white">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openEditDialog(customer)}
                              className="text-zinc-400 hover:text-white"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteCustomer(customer._id)}
                              className="text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Add/Edit Dialog */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto border-zinc-800 bg-zinc-900">
              <DialogHeader>
                <DialogTitle className="text-white">
                  {editingCustomer ? 'Edit Customer' : 'Add Customer'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-zinc-300">Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="mt-1.5 border-zinc-700 bg-zinc-800 text-white"
                    required
                  />
                </div>
                <div>
                  <Label className="text-zinc-300">Email</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="mt-1.5 border-zinc-700 bg-zinc-800 text-white"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300">Phone</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="mt-1.5 border-zinc-700 bg-zinc-800 text-white"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300">Gender</Label>
                  <Select value={formData.gender} onValueChange={(v) => setFormData({ ...formData, gender: v as typeof formData.gender })}>
                    <SelectTrigger className="mt-1.5 border-zinc-700 bg-zinc-800 text-white">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700">
                      <SelectItem value="not-specified">Not specified</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-zinc-300">Occupation</Label>
                  <Input
                    value={formData.occupation}
                    onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                    className="mt-1.5 border-zinc-700 bg-zinc-800 text-white"
                  />
                </div>
                <div>
                  <Label className="text-zinc-300">Date of Birth</Label>
                  <Input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="mt-1.5 border-zinc-700 bg-zinc-800 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-zinc-300">Address</Label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="mt-1.5 border-zinc-700 bg-zinc-800 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-zinc-300">Tags (comma separated)</Label>
                  <Input
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    placeholder="vip, lead, enterprise"
                    className="mt-1.5 border-zinc-700 bg-zinc-800 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-zinc-300">Notes</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="mt-1.5 border-zinc-700 bg-zinc-800 text-white"
                    rows={3}
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="border-zinc-700 text-zinc-300">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-violet-600 hover:bg-violet-700">
                    {editingCustomer ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </ProtectedLayout>
  );
}