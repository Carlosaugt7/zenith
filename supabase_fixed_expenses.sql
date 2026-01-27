-- Create fixed_expenses table
create table if not exists public.fixed_expenses (
  id uuid not null default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  amount numeric not null,
  category text not null,
  due_day integer not null check (due_day >= 1 and due_day <= 31),
  active boolean default true,
  created_at timestamptz default now(),
  primary key (id)
);

-- Add fixed_expense_id to bills to track generated bills
alter table public.bills 
add column if not exists fixed_expense_id uuid references public.fixed_expenses(id);

-- Enable RLS
alter table public.fixed_expenses enable row level security;

-- Policies
create policy "Users can view their own fixed expenses" on public.fixed_expenses
  for select using (auth.uid() = user_id);

create policy "Users can insert their own fixed expenses" on public.fixed_expenses
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own fixed expenses" on public.fixed_expenses
  for update using (auth.uid() = user_id);

create policy "Users can delete their own fixed expenses" on public.fixed_expenses
  for delete using (auth.uid() = user_id);
