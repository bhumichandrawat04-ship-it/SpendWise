
// ==========================================
// 1. GET HTML ELEMENTS
// ==========================================

const expenseInputForm = document.getElementById("expenseInputForm");

const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const descriptionInput = document.getElementById("description");

const sidebarAddExpenseBtn = document.getElementById("sidebarAddExpenseBtn");

const totalSpent = document.getElementById("totalSpent");
const monthlySpent = document.getElementById("monthlySpent");
const todaySpent = document.getElementById("todaySpent");

const currentBalanceAmount = document.getElementById("currentBalanceAmount");

const transactionList = document.getElementById("transactionList");

const searchInput = document.getElementById("searchInput");

const categoryChart = document.getElementById("categoryChart");

const monthSelector = document.getElementById("monthSelector");
const selectedMonthTotal = document.getElementById("selectedMonthTotal");
const monthlyCategoryChart = document.getElementById("monthlyCategoryChart");

const filterToggleBtn = document.getElementById("filterToggleBtn");
const filterPanel = document.getElementById("filterPanel");
const closeFilterBtn = document.getElementById("closeFilterBtn");

const categoryFilter = document.getElementById("categoryFilter");
const monthFilter = document.getElementById("monthFilter");
const amountCondition = document.getElementById("amountCondition");
const filterAmount = document.getElementById("filterAmount");

const applyFiltersBtn = document.getElementById("applyFiltersBtn");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");

const submitButton = expenseInputForm.querySelector('button[type="submit"]');


// ==========================================
// 2. FINANCIAL DATA FROM FLASK
// ==========================================

const configElement = document.getElementById("spendWiseConfig");

const startingBalance = Number(
    configElement?.dataset.startingBalance ?? 0
);

const savingLimit = Number(
    configElement?.dataset.savingLimit ?? 0
);


// ==========================================
// 3. INITIAL DATA
// ==========================================

let expenses = [];

let editExpenseId = null;

let activeFilters = {
    category: "all",
    month: "all",
    condition: "all",
    amount: ""
};


// ==========================================
// 4. HELPER FUNCTIONS
// ==========================================

// Format amount into Indian currency

function formatCurrency(amount) {

    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });

}


// Get today's date

function getTodayDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// Calculate current month's expenses

function getCurrentMonthExpenses() {

    const today = new Date();

    const currentMonth = today.getMonth();

    const currentYear = today.getFullYear();

    return expenses.reduce(function (sum, expense) {

        const expenseDate = new Date(expense.date + "T00:00:00");

        if (
            expenseDate.getMonth() === currentMonth &&
            expenseDate.getFullYear() === currentYear
        ) {

            return sum + Number(expense.amount);

        }

        return sum;

    }, 0);

}


// Escape user-entered text before inserting into HTML

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function (character) {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


// ==========================================
// 5. LOAD EXPENSES FROM DATABASE
// ==========================================

async function loadExpenses() {

    try {

        const response = await fetch("/expenses");

        if (!response.ok) {
            throw new Error("Unable to load expenses.");
        }

        expenses = await response.json();

        displayExpenses();

    } catch (error) {

        console.error("Error loading expenses:", error);

        alert("Unable to load expenses. Please refresh the page.");

    }

}


// ==========================================
// 6. SAVING LIMIT WARNING
// ==========================================

function checkSavingLimit(currentBalance) {

    if (currentBalance < savingLimit) {

        alert(
            "Your balance has dropped below your saving limit. Need to control your expenses!"
        );

    }

}


// ==========================================
// 7. OPEN ADD EXPENSE FORM
// ==========================================

sidebarAddExpenseBtn.addEventListener("click", function () {

    expenseInputForm.reset();

    editExpenseId = null;

    submitButton.textContent = "Save Expense";

    dateInput.value = getTodayDate();

    const expenseFormSection = document.getElementById("expenseForm");

    expenseFormSection.style.display = "block";

    expenseFormSection.scrollIntoView({
        behavior: "smooth"
    });

});


// Set today's date when page loads

dateInput.value = getTodayDate();


// ==========================================
// 8. ADD AND UPDATE EXPENSE
// ==========================================

expenseInputForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const amount = Number(amountInput.value);

    const category = categoryInput.value;

    const date = dateInput.value;

    const description = descriptionInput.value.trim();


    // Validation

    if (!Number.isFinite(amount) || amount <= 0) {

        alert("Please enter a valid amount.");

        return;

    }


    if (!category || !date) {

        alert("Please fill in all required fields.");

        return;

    }


    const expenseData = {
        amount: amount,
        category: category,
        date: date,
        description: description
    };


    try {

        let response;


        // Update existing expense

        if (editExpenseId !== null) {

            response = await fetch(`/update_expense/${editExpenseId}`, {

                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(expenseData)

            });

        }


        // Add new expense

        else {

            response = await fetch("/add_expense", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(expenseData)

            });

        }


        const result = await response.json();


        if (!response.ok) {

            throw new Error(result.error || "Unable to save expense.");

        }


        editExpenseId = null;

        submitButton.textContent = "Save Expense";

        expenseInputForm.reset();

        dateInput.value = getTodayDate();

        await loadExpenses();


    } catch (error) {

        console.error("Error saving expense:", error);

        alert(error.message || "Something went wrong while saving the expense.");

    }

});


// ==========================================
// 9. DISPLAY EXPENSES
// ==========================================

function displayExpenses() {

    updateSummaryCards();

    updateCategoryChart();

    updateMonthlyReport();

    displayTransactions();

}


// ==========================================
// 10. UPDATE SUMMARY CARDS
// ==========================================

function updateSummaryCards() {

    const today = getTodayDate();


    // Total spending

    const total = expenses.reduce(function (sum, expense) {

        return sum + Number(expense.amount);

    }, 0);


    // Current month spending

    const monthlyTotal = getCurrentMonthExpenses();


    // Today's spending

    const todayTotal = expenses.reduce(function (sum, expense) {

        if (expense.date === today) {

            return sum + Number(expense.amount);

        }

        return sum;

    }, 0);


    totalSpent.textContent = formatCurrency(total);

    monthlySpent.textContent = formatCurrency(monthlyTotal);

    todaySpent.textContent = formatCurrency(todayTotal);


    // Calculate current balance

    const currentBalance = startingBalance - monthlyTotal;


    // Update current balance card

    if (currentBalanceAmount) {

        currentBalanceAmount.textContent = formatCurrency(currentBalance);

    }


    // Check saving limit

    checkSavingLimit(currentBalance);

}


// ==========================================
// 11. UPDATE CATEGORY CHART
// ==========================================

function updateCategoryChart() {

    const categoryTotals = {};


    expenses.forEach(function (expense) {

        const category = expense.category;

        categoryTotals[category] =

            (categoryTotals[category] || 0) + Number(expense.amount);

    });


    const categories = Object.keys(categoryTotals);


    if (categories.length === 0) {

        categoryChart.innerHTML = "<p>No expense data available yet.</p>";

        return;

    }


    const maxAmount = Math.max(...Object.values(categoryTotals));


    categoryChart.innerHTML = categories.map(function (category) {

        const amount = categoryTotals[category];

        const percentage = (amount / maxAmount) * 100;


        return `

            <div class="category-item">

                <div class="category-info">

                    <span>${escapeHTML(category)}</span>

                    <span>${formatCurrency(amount)}</span>

                </div>

                <div class="category-bar-bg">

                    <div class="category-bar"

                        style="width: ${percentage}%">

                    </div>

                </div>

            </div>

        `;

    }).join("");

}


// ==========================================
// 12. POPULATE MONTH SELECTOR
// ==========================================

function populateMonthSelector() {

    const today = new Date();

    monthSelector.innerHTML = "";


    // Show current month and previous 11 months

    for (let i = 0; i < 12; i++) {

        const date = new Date(

            today.getFullYear(),

            today.getMonth() - i,

            1

        );


        const monthName = date.toLocaleString("en-IN", {

            month: "long",

            year: "numeric"

        });


        const option = document.createElement("option");

        option.value = `${date.getFullYear()}-${String(

            date.getMonth() + 1

        ).padStart(2, "0")}`;

        option.textContent = monthName;


        monthSelector.appendChild(option);

    }

}


// ==========================================
// 13. UPDATE MONTHLY REPORT
// ==========================================

function updateMonthlyReport() {

    const selectedMonth = monthSelector.value;


    if (!selectedMonth) {

        return;

    }


    const monthlyExpenses = expenses.filter(function (expense) {

        return expense.date.startsWith(selectedMonth);

    });


    const total = monthlyExpenses.reduce(function (sum, expense) {

        return sum + Number(expense.amount);

    }, 0);


    selectedMonthTotal.textContent = formatCurrency(total);


    const categoryTotals = {};


    monthlyExpenses.forEach(function (expense) {

        const category = expense.category;

        categoryTotals[category] =

            (categoryTotals[category] || 0) + Number(expense.amount);

    });


    const categories = Object.keys(categoryTotals);


    if (categories.length === 0) {

        monthlyCategoryChart.innerHTML =

            "<p>No expense data available.</p>";

        return;

    }


    const maxAmount = Math.max(...Object.values(categoryTotals));


    monthlyCategoryChart.innerHTML = categories.map(function (category) {

        const amount = categoryTotals[category];

        const percentage = (amount / maxAmount) * 100;


        return `

            <div class="category-item">

                <div class="category-info">

                    <span>${escapeHTML(category)}</span>

                    <span>${formatCurrency(amount)}</span>

                </div>

                <div class="category-bar-bg">

                    <div class="category-bar"

                        style="width: ${percentage}%">

                    </div>

                </div>

            </div>

        `;

    }).join("");

}


// Change report when month changes

monthSelector.addEventListener("change", updateMonthlyReport);


// ==========================================
// 14. DISPLAY TRANSACTIONS
// ==========================================

function displayTransactions() {

    let filteredExpenses = [...expenses];


    // Search filter

    const searchValue = searchInput.value.toLowerCase().trim();


    if (searchValue !== "") {

        filteredExpenses = filteredExpenses.filter(function (expense) {

            return (

                expense.category.toLowerCase().includes(searchValue) ||

                (expense.description || "").toLowerCase().includes(searchValue)

            );

        });

    }


    // Category filter

    if (activeFilters.category !== "all") {

        filteredExpenses = filteredExpenses.filter(function (expense) {

            return expense.category === activeFilters.category;

        });

    }


    // Month filter

    if (activeFilters.month !== "all") {

        filteredExpenses = filteredExpenses.filter(function (expense) {

            const expenseMonth = new Date(

                expense.date + "T00:00:00"

            ).getMonth();


            return expenseMonth === Number(activeFilters.month);

        });

    }


    // Amount filter

    if (activeFilters.amount !== "") {

        const filterValue = Number(activeFilters.amount);


        filteredExpenses = filteredExpenses.filter(function (expense) {

            const expenseAmount = Number(expense.amount);


            if (activeFilters.condition === "greater") {

                return expenseAmount > filterValue;

            }

            if (activeFilters.condition === "less") {

                return expenseAmount < filterValue;

            }

            if (activeFilters.condition === "equal") {

                return expenseAmount === filterValue;

            }

            return true;

        });

    }


    // Sort newest transactions first

    filteredExpenses.sort(function (a, b) {

        return new Date(b.date) - new Date(a.date);

    });


    // Empty state

    if (filteredExpenses.length === 0) {

        transactionList.innerHTML = `

            <p class="empty">

                ${expenses.length === 0

                    ? "No transactions yet."

                    : "No such transaction yet."

                }

            </p>

        `;

        return;

    }


    // Display transactions

    transactionList.innerHTML = filteredExpenses.map(function (expense) {

        return `

            <div class="transaction-item">

                <div class="transaction-info">

                    <h3>${escapeHTML(expense.category)}</h3>

                    <p>${escapeHTML(expense.description || "No description")}</p>

                    <small>${escapeHTML(expense.date)}</small>

                </div>


                <div class="transaction-actions">

                    <h3>${formatCurrency(expense.amount)}</h3>

                    <button

                        type="button"

                        class="edit-btn"

                        data-id="${expense.id}">

                        Edit

                    </button>


                    <button

                        type="button"

                        class="delete-btn"

                        data-id="${expense.id}">

                        Delete

                    </button>

                </div>

            </div>

        `;

    }).join("");

}


// ==========================================
// 15. SEARCH TRANSACTIONS
// ==========================================

searchInput.addEventListener("input", function () {

    displayTransactions();

});


// ==========================================
// 16. OPEN AND CLOSE FILTER PANEL
// ==========================================

filterToggleBtn.addEventListener("click", function () {

    filterPanel.style.display =

        filterPanel.style.display === "none"

            ? "block"

            : "none";

});


closeFilterBtn.addEventListener("click", function () {

    filterPanel.style.display = "none";

});


// ==========================================
// 17. APPLY FILTERS
// ==========================================

applyFiltersBtn.addEventListener("click", function () {

    activeFilters.category = categoryFilter.value;

    activeFilters.month = monthFilter.value;

    activeFilters.condition = amountCondition.value;

    activeFilters.amount = filterAmount.value;


    displayTransactions();

    filterPanel.style.display = "none";

});


// ==========================================
// 18. CLEAR FILTERS
// ==========================================

clearFiltersBtn.addEventListener("click", function () {

    categoryFilter.value = "all";

    monthFilter.value = "all";

    amountCondition.value = "all";

    filterAmount.value = "";

    searchInput.value = "";


    activeFilters = {

        category: "all",

        month: "all",

        condition: "all",

        amount: ""

    };


    displayTransactions();

});


// ==========================================
// 19. EDIT AND DELETE TRANSACTIONS
// ==========================================

transactionList.addEventListener("click", async function (event) {

    const expenseId = Number(event.target.dataset.id);


    // EDIT EXPENSE

    if (event.target.classList.contains("edit-btn")) {

        const selectedExpense = expenses.find(function (expense) {

            return expense.id === expenseId;

        });


        if (!selectedExpense) {

            return;

        }


        editExpenseId = selectedExpense.id;


        amountInput.value = selectedExpense.amount;

        categoryInput.value = selectedExpense.category;

        dateInput.value = selectedExpense.date;

        descriptionInput.value = selectedExpense.description || "";


        submitButton.textContent = "Update Expense";


        const expenseFormSection = document.getElementById("expenseForm");

        expenseFormSection.style.display = "block";

        expenseFormSection.scrollIntoView({

            behavior: "smooth"

        });

    }


    // DELETE EXPENSE

    if (event.target.classList.contains("delete-btn")) {

        const confirmation = confirm(

            "Are you sure you want to delete this expense?"

        );


        if (!confirmation) {

            return;

        }


        try {

            const response = await fetch(`/delete_expense/${expenseId}`, {

                method: "DELETE"

            });


            const result = await response.json();


            if (!response.ok) {

                throw new Error(result.error || "Unable to delete expense.");

            }


            await loadExpenses();


        } catch (error) {

            console.error("Error deleting expense:", error);

            alert(error.message || "Something went wrong while deleting the expense.");

        }

    }

});


// ==========================================
// 20. INITIALIZE APPLICATION
// ==========================================

// Populate month selector first

populateMonthSelector();


// Load saved expenses from database

loadExpenses();
