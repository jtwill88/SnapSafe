"""
PPE Vault Financial Analysis
Plots revenue and net return as a function of companies and employees
"""

import numpy as np
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter

# Pricing Model
PRICING = {
    '90-day': 0.50,      # $/employee/month
    '1-year': 1.00,      # $/employee/month
    'custom-3yr': 1.50,  # Example: 1.00 + (3-1)*0.25
    'custom-5yr': 2.00,  # Example: 1.00 + (5-1)*0.25
}

# Cost Structure (per employee per month)
COSTS = {
    'firebase_storage': 0.59,    # Storage costs for photos
    'firebase_firestore': 0.05,  # Firestore operations
    'bandwidth': 0.02,            # Data transfer
    'stripe_fee': 0.029,          # 2.9% of revenue (as % multiplier)
    'stripe_fixed': 0.30,         # $0.30 per transaction
    'support': 0.05,              # Customer support overhead
}

# Calculate total fixed costs per employee
FIXED_COST_PER_EMPLOYEE = (
    COSTS['firebase_storage'] + 
    COSTS['firebase_firestore'] + 
    COSTS['bandwidth'] + 
    COSTS['support']
)

def calculate_revenue(num_companies, avg_employees_per_company, plan_mix):
    """
    Calculate monthly revenue
    
    plan_mix: dict with plan distribution (e.g., {'90-day': 0.3, '1-year': 0.6, 'custom-3yr': 0.1})
    """
    total_employees = num_companies * avg_employees_per_company
    revenue = 0
    
    for plan, percentage in plan_mix.items():
        employees_on_plan = total_employees * percentage
        revenue += employees_on_plan * PRICING[plan]
    
    return revenue

def calculate_costs(num_companies, avg_employees_per_company, avg_revenue_per_employee):
    """Calculate monthly costs"""
    total_employees = num_companies * avg_employees_per_company
    
    # Fixed costs per employee
    fixed_costs = total_employees * FIXED_COST_PER_EMPLOYEE
    
    # Stripe percentage fee (2.9% of revenue)
    revenue = total_employees * avg_revenue_per_employee
    stripe_percentage = revenue * COSTS['stripe_fee']
    
    # Stripe fixed fee ($0.30 per company per month - assuming monthly billing)
    stripe_fixed = num_companies * COSTS['stripe_fixed']
    
    total_costs = fixed_costs + stripe_percentage + stripe_fixed
    
    return total_costs

def calculate_net_return(num_companies, avg_employees_per_company, plan_mix):
    """Calculate net return (profit)"""
    revenue = calculate_revenue(num_companies, avg_employees_per_company, plan_mix)
    
    # Calculate weighted average revenue per employee for cost calculation
    avg_revenue_per_employee = sum(PRICING[plan] * pct for plan, pct in plan_mix.items())
    
    costs = calculate_costs(num_companies, avg_employees_per_company, avg_revenue_per_employee)
    
    return revenue - costs

def plot_by_companies():
    """Plot revenue and net return as function of number of companies"""
    
    # Scenario: Average 50 employees per company
    avg_employees = 50
    
    # Conservative plan mix (more people on cheaper plans)
    plan_mix = {
        '90-day': 0.25,
        '1-year': 0.60,
        'custom-3yr': 0.10,
        'custom-5yr': 0.05
    }
    
    companies = np.arange(1, 101, 1)  # 1 to 100 companies
    revenues = []
    net_returns = []
    
    for num_companies in companies:
        revenue = calculate_revenue(num_companies, avg_employees, plan_mix)
        net_return = calculate_net_return(num_companies, avg_employees, plan_mix)
        revenues.append(revenue)
        net_returns.append(net_return)
    
    # Create plot
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(12, 10))
    
    # Revenue plot
    ax1.plot(companies, revenues, 'b-', linewidth=2, label='Monthly Revenue')
    ax1.fill_between(companies, revenues, alpha=0.3)
    ax1.set_xlabel('Number of Companies', fontsize=12, fontweight='bold')
    ax1.set_ylabel('Monthly Revenue ($)', fontsize=12, fontweight='bold')
    ax1.set_title(f'PPE Vault Revenue Growth\n(Avg {avg_employees} employees/company)', 
                  fontsize=14, fontweight='bold', pad=20)
    ax1.grid(True, alpha=0.3)
    ax1.yaxis.set_major_formatter(FuncFormatter(lambda x, p: f'${x:,.0f}'))
    
    # Add milestone markers
    milestones = [10, 25, 50, 75, 100]
    for milestone in milestones:
        if milestone <= len(companies):
            idx = milestone - 1
            ax1.axvline(x=milestone, color='red', linestyle='--', alpha=0.3)
            ax1.text(milestone, revenues[idx], f'  ${revenues[idx]:,.0f}', 
                    fontsize=9, verticalalignment='bottom')
    
    # Net return plot
    ax2.plot(companies, net_returns, 'g-', linewidth=2, label='Net Profit')
    ax2.fill_between(companies, net_returns, alpha=0.3, 
                     where=[nr >= 0 for nr in net_returns], color='green', label='Profitable')
    ax2.fill_between(companies, net_returns, alpha=0.3, 
                     where=[nr < 0 for nr in net_returns], color='red', label='Loss')
    ax2.axhline(y=0, color='black', linestyle='-', linewidth=1)
    ax2.set_xlabel('Number of Companies', fontsize=12, fontweight='bold')
    ax2.set_ylabel('Monthly Net Profit ($)', fontsize=12, fontweight='bold')
    ax2.set_title('PPE Vault Net Return (Profit After Costs)', 
                  fontsize=14, fontweight='bold', pad=20)
    ax2.grid(True, alpha=0.3)
    ax2.yaxis.set_major_formatter(FuncFormatter(lambda x, p: f'${x:,.0f}'))
    ax2.legend(loc='upper left')
    
    # Find break-even point
    break_even_idx = next((i for i, nr in enumerate(net_returns) if nr >= 0), None)
    if break_even_idx:
        ax2.axvline(x=companies[break_even_idx], color='orange', linestyle='--', linewidth=2)
        ax2.text(companies[break_even_idx], net_returns[break_even_idx], 
                f'  Break-even: {companies[break_even_idx]} companies', 
                fontsize=10, fontweight='bold', verticalalignment='bottom')
    
    plt.tight_layout()
    plt.savefig('/workspaces/SnapSafe/Finances/revenue_by_companies.png', dpi=300, bbox_inches='tight')
    print("✅ Saved: revenue_by_companies.png")
    
    return fig

def plot_by_employees():
    """Plot revenue and net return as function of total employees"""
    
    # Assuming fixed number of companies, varying employees per company
    num_companies = 25
    
    # Plan mix
    plan_mix = {
        '90-day': 0.25,
        '1-year': 0.60,
        'custom-3yr': 0.10,
        'custom-5yr': 0.05
    }
    
    employees_per_company = np.arange(10, 201, 5)  # 10 to 200 employees per company
    total_employees_list = employees_per_company * num_companies
    
    revenues = []
    net_returns = []
    
    for avg_emp in employees_per_company:
        revenue = calculate_revenue(num_companies, avg_emp, plan_mix)
        net_return = calculate_net_return(num_companies, avg_emp, plan_mix)
        revenues.append(revenue)
        net_returns.append(net_return)
    
    # Create plot
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(12, 10))
    
    # Revenue plot
    ax1.plot(total_employees_list, revenues, 'b-', linewidth=2)
    ax1.fill_between(total_employees_list, revenues, alpha=0.3)
    ax1.set_xlabel('Total Employees Across All Companies', fontsize=12, fontweight='bold')
    ax1.set_ylabel('Monthly Revenue ($)', fontsize=12, fontweight='bold')
    ax1.set_title(f'PPE Vault Revenue by Total Employees\n({num_companies} companies)', 
                  fontsize=14, fontweight='bold', pad=20)
    ax1.grid(True, alpha=0.3)
    ax1.yaxis.set_major_formatter(FuncFormatter(lambda x, p: f'${x:,.0f}'))
    
    # Net return plot
    ax2.plot(total_employees_list, net_returns, 'g-', linewidth=2)
    ax2.fill_between(total_employees_list, net_returns, alpha=0.3,
                     where=[nr >= 0 for nr in net_returns], color='green')
    ax2.fill_between(total_employees_list, net_returns, alpha=0.3,
                     where=[nr < 0 for nr in net_returns], color='red')
    ax2.axhline(y=0, color='black', linestyle='-', linewidth=1)
    ax2.set_xlabel('Total Employees Across All Companies', fontsize=12, fontweight='bold')
    ax2.set_ylabel('Monthly Net Profit ($)', fontsize=12, fontweight='bold')
    ax2.set_title('PPE Vault Net Return by Total Employees', 
                  fontsize=14, fontweight='bold', pad=20)
    ax2.grid(True, alpha=0.3)
    ax2.yaxis.set_major_formatter(FuncFormatter(lambda x, p: f'${x:,.0f}'))
    
    plt.tight_layout()
    plt.savefig('/workspaces/SnapSafe/Finances/revenue_by_employees.png', dpi=300, bbox_inches='tight')
    print("✅ Saved: revenue_by_employees.png")
    
    return fig

def plot_scenario_comparison():
    """Compare different business scenarios"""
    
    scenarios = {
        'Conservative': {'90-day': 0.40, '1-year': 0.50, 'custom-3yr': 0.08, 'custom-5yr': 0.02},
        'Balanced': {'90-day': 0.25, '1-year': 0.60, 'custom-3yr': 0.10, 'custom-5yr': 0.05},
        'Optimistic': {'90-day': 0.15, '1-year': 0.55, 'custom-3yr': 0.20, 'custom-5yr': 0.10},
    }
    
    avg_employees = 50
    companies = np.arange(1, 101, 1)
    
    fig, ax = plt.subplots(figsize=(14, 8))
    
    colors = {'Conservative': 'orange', 'Balanced': 'blue', 'Optimistic': 'green'}
    
    for scenario_name, plan_mix in scenarios.items():
        net_returns = [calculate_net_return(n, avg_employees, plan_mix) for n in companies]
        ax.plot(companies, net_returns, linewidth=2, label=scenario_name, 
                color=colors[scenario_name])
    
    ax.axhline(y=0, color='black', linestyle='-', linewidth=1)
    ax.set_xlabel('Number of Companies', fontsize=12, fontweight='bold')
    ax.set_ylabel('Monthly Net Profit ($)', fontsize=12, fontweight='bold')
    ax.set_title(f'PPE Vault Scenario Comparison\n(Avg {avg_employees} employees/company)', 
                 fontsize=14, fontweight='bold', pad=20)
    ax.grid(True, alpha=0.3)
    ax.yaxis.set_major_formatter(FuncFormatter(lambda x, p: f'${x:,.0f}'))
    ax.legend(loc='upper left', fontsize=11)
    
    plt.tight_layout()
    plt.savefig('/workspaces/SnapSafe/Finances/scenario_comparison.png', dpi=300, bbox_inches='tight')
    print("✅ Saved: scenario_comparison.png")
    
    return fig

def print_summary_table():
    """Print a summary table of key metrics"""
    
    print("\n" + "="*70)
    print(" PPE VAULT FINANCIAL SUMMARY")
    print("="*70)
    
    print("\n📊 PRICING MODEL:")
    for plan, price in PRICING.items():
        print(f"  {plan:15s}: ${price:.2f}/employee/month")
    
    print("\n💰 COST STRUCTURE (per employee per month):")
    print(f"  Firebase Storage  : ${COSTS['firebase_storage']:.2f}")
    print(f"  Firebase Firestore: ${COSTS['firebase_firestore']:.2f}")
    print(f"  Bandwidth         : ${COSTS['bandwidth']:.2f}")
    print(f"  Support           : ${COSTS['support']:.2f}")
    print(f"  Stripe Fee        : {COSTS['stripe_fee']*100:.1f}% of revenue")
    print(f"  {'─'*40}")
    print(f"  TOTAL FIXED       : ${FIXED_COST_PER_EMPLOYEE:.2f}/employee")
    
    print("\n📈 SAMPLE SCENARIOS:")
    
    scenarios = [
        (10, 50, {'90-day': 0.25, '1-year': 0.60, 'custom-3yr': 0.10, 'custom-5yr': 0.05}),
        (25, 50, {'90-day': 0.25, '1-year': 0.60, 'custom-3yr': 0.10, 'custom-5yr': 0.05}),
        (50, 50, {'90-day': 0.25, '1-year': 0.60, 'custom-3yr': 0.10, 'custom-5yr': 0.05}),
        (100, 50, {'90-day': 0.25, '1-year': 0.60, 'custom-3yr': 0.10, 'custom-5yr': 0.05}),
    ]
    
    print(f"\n  {'Companies':<12} {'Employees':<12} {'Revenue':<15} {'Costs':<15} {'Profit':<15}")
    print(f"  {'-'*70}")
    
    for companies, avg_emp, plan_mix in scenarios:
        total_emp = companies * avg_emp
        revenue = calculate_revenue(companies, avg_emp, plan_mix)
        avg_rev_per_emp = sum(PRICING[plan] * pct for plan, pct in plan_mix.items())
        costs = calculate_costs(companies, avg_emp, avg_rev_per_emp)
        profit = revenue - costs
        
        print(f"  {companies:<12} {total_emp:<12,} ${revenue:<14,.2f} ${costs:<14,.2f} ${profit:<14,.2f}")
    
    print("\n" + "="*70 + "\n")

if __name__ == "__main__":
    print("\n🚀 PPE Vault Financial Analysis\n")
    
    # Generate all plots
    print("Generating plots...\n")
    
    plot_by_companies()
    plot_by_employees()
    plot_scenario_comparison()
    
    print_summary_table()
    
    print("✅ All plots generated in /workspaces/SnapSafe/Finances/\n")
    print("📊 View the plots to analyze revenue and profitability!")
