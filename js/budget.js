/**
 * budget.js
 * Add/delete expenses, grouped by category and by day, all in localStorage.
 */

const BUDGET_CATEGORIES = ['Accommodation', 'Food', 'Transport', 'Tickets', 'Shopping', 'Other'];
const CATEGORY_ICON = {
  Accommodation: 'fa-bed', Food: 'fa-utensils', Transport: 'fa-bus',
  Tickets: 'fa-ticket', Shopping: 'fa-bag-shopping', Other: 'fa-circle-dot',
};

function getExpenses() {
  return Storage.get('expenses', []);
}

function saveExpenses(list) {
  Storage.set('expenses', list);
}

function addExpense({ label, amount, category, day }) {
  const list = getExpenses();
  list.push({
    id: 'exp_' + Date.now() + '_' + Math.round(Math.random() * 1000),
    label, amount: Number(amount), category, day: Number(day) || null,
    createdAt: new Date().toISOString(),
  });
  saveExpenses(list);
}

function deleteExpense(id) {
  saveExpenses(getExpenses().filter((e) => e.id !== id));
}

function renderBudget() {
  const list = getExpenses();
  const budgetCap = Storage.get('budget_cap', 0);
  const total = list.reduce((sum, e) => sum + e.amount, 0);

  const totalEl = document.getElementById('budget-total');
  if (totalEl) totalEl.textContent = `€${total.toFixed(2)}`;

  const capEl = document.getElementById('budget-cap-display');
  if (capEl) capEl.textContent = budgetCap ? `€${budgetCap.toFixed(2)}` : 'Not set';

  const remainingEl = document.getElementById('budget-remaining');
  if (remainingEl) {
    const remaining = budgetCap - total;
    remainingEl.textContent = budgetCap ? `€${remaining.toFixed(2)}` : '—';
    remainingEl.classList.toggle('text-danger', remaining < 0);
  }

  // By category
  const byCategory = document.getElementById('budget-by-category');
  if (byCategory) {
    const maxCat = Math.max(1, ...BUDGET_CATEGORIES.map((c) => list.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0)));
    byCategory.innerHTML = BUDGET_CATEGORIES.map((cat) => {
      const sum = list.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0);
      const pct = Math.round((sum / maxCat) * 100);
      return `
        <div class="budget-cat-row">
          <div class="budget-cat-row__label"><i class="fa-solid ${CATEGORY_ICON[cat]}"></i> ${cat}</div>
          <div class="budget-cat-row__bar"><span style="width:${pct}%"></span></div>
          <div class="budget-cat-row__value">€${sum.toFixed(2)}</div>
        </div>`;
    }).join('');
  }

  // By day
  const byDay = document.getElementById('budget-by-day');
  if (byDay) {
    const days = [1, 2, 3, 4];
    byDay.innerHTML = days.map((d) => {
      const sum = list.filter((e) => e.day === d).reduce((s, e) => s + e.amount, 0);
      return `<div class="budget-day-chip"><span>Day ${d}</span><strong>€${sum.toFixed(2)}</strong></div>`;
    }).join('');
  }

  // Expense list
  const listEl = document.getElementById('expense-list');
  if (listEl) {
    if (!list.length) {
      listEl.innerHTML = '<li class="empty-state">No expenses logged yet — add your first one above.</li>';
    } else {
      listEl.innerHTML = [...list].reverse().map((e) => `
        <li class="expense-row" data-id="${e.id}">
          <div class="expense-row__icon"><i class="fa-solid ${CATEGORY_ICON[e.category] || 'fa-circle-dot'}"></i></div>
          <div class="expense-row__body">
            <strong>${e.label}</strong>
            <span>${e.category}${e.day ? ` · Day ${e.day}` : ''}</span>
          </div>
          <div class="expense-row__amount">€${e.amount.toFixed(2)}</div>
          <button class="icon-btn" data-action="delete-expense" aria-label="Delete expense"><i class="fa-solid fa-trash"></i></button>
        </li>
      `).join('');
    }
  }

  wireExpenseDeletes();
}

function wireExpenseDeletes() {
  document.querySelectorAll('[data-action="delete-expense"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.expense-row');
      deleteExpense(row.dataset.id);
      renderBudget();
      showToast('Expense deleted');
    });
  });
}

function wireBudgetForm() {
  const form = document.getElementById('expense-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const label = data.get('label')?.trim();
    const amount = parseFloat(data.get('amount'));
    const category = data.get('category');
    const day = data.get('day');
    if (!label || !amount || amount <= 0) {
      showToast('Add a label and a valid amount', 'error');
      return;
    }
    addExpense({ label, amount, category, day });
    form.reset();
    renderBudget();
    showToast('Expense added');
  });

  const capForm = document.getElementById('budget-cap-form');
  capForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const cap = parseFloat(new FormData(capForm).get('cap'));
    Storage.set('budget_cap', cap || 0);
    renderBudget();
    showToast('Budget updated');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('expense-form')) {
    wireBudgetForm();
    renderBudget();
  }
});
