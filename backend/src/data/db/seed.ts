import { getDatabase } from './sqlite'
import { logger } from '../../utils/logger'

/**
 * Seed Database with POC Data
 * 
 * Creates realistic mock tables and data for testing screen generation.
 * Tables mirror expected data lake structure for easy migration.
 * 
 * Tables:
 * - work_orders: Work order management
 * - customers: Customer records
 * - products: Product catalog
 * - employees: Employee directory
 * - departments: Department structure
 * - categories: Product categories
 */

export function seedDatabase(): void {
  const db = getDatabase()
  
  logger.info('[Seed] Starting database seed...')

  // Create tables
  createTables(db)

  // Insert seed data
  seedWorkOrders(db)
  seedCustomers(db)
  seedProducts(db)
  seedEmployees(db)
  seedDepartments(db)
  seedCategories(db)

  logger.info('[Seed] Database seeded successfully')
}

function createTables(db: any): void {
  // Work Orders table
  db.exec(`
    CREATE TABLE IF NOT EXISTS work_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL CHECK(status IN ('open', 'in_progress', 'completed', 'cancelled')),
      priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
      assignee TEXT,
      customer_id INTEGER,
      created_date TEXT NOT NULL,
      due_date TEXT,
      completed_date TEXT,
      estimated_hours REAL,
      actual_hours REAL
    )
  `)

  // Customers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      company TEXT,
      tier TEXT CHECK(tier IN ('bronze', 'silver', 'gold', 'platinum')),
      created_date TEXT NOT NULL,
      last_contact_date TEXT,
      total_orders INTEGER DEFAULT 0,
      lifetime_value REAL DEFAULT 0.0
    )
  `)

  // Products table
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      category_id INTEGER,
      description TEXT,
      price REAL NOT NULL,
      cost REAL,
      stock INTEGER DEFAULT 0,
      unit TEXT,
      is_active INTEGER DEFAULT 1,
      created_date TEXT NOT NULL
    )
  `)

  // Employees table
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL,
      department_id INTEGER,
      manager_id INTEGER,
      hire_date TEXT NOT NULL,
      phone TEXT,
      is_active INTEGER DEFAULT 1
    )
  `)

  // Departments table
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      head_id INTEGER,
      budget REAL,
      created_date TEXT NOT NULL
    )
  `)

  // Categories table
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      parent_id INTEGER,
      is_active INTEGER DEFAULT 1
    )
  `)

  logger.info('[Seed] Tables created')
}

function seedWorkOrders(db: any): void {
  const count = db.prepare('SELECT COUNT(*) as count FROM work_orders').get().count
  if (count > 0) {
    logger.info('[Seed] work_orders already seeded')
    return
  }

  const insert = db.prepare(`
    INSERT INTO work_orders (title, description, status, priority, assignee, customer_id, created_date, due_date, estimated_hours)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const workOrders = [
    ['Fix HVAC System', 'Air conditioning unit not working in Building A', 'open', 'urgent', 'John Smith', 1, '2026-01-15', '2026-01-20', 4],
    ['Replace Broken Window', 'Window cracked in office 305', 'in_progress', 'high', 'Jane Doe', 2, '2026-01-14', '2026-01-18', 2],
    ['Electrical Inspection', 'Quarterly safety inspection', 'completed', 'medium', 'Mike Johnson', 1, '2026-01-10', '2026-01-15', 6],
    ['Painting Office Walls', 'Repaint executive suite', 'open', 'low', 'Sarah Williams', 3, '2026-01-16', '2026-01-25', 16],
    ['Plumbing Repair', 'Leak in restroom on 2nd floor', 'in_progress', 'high', 'John Smith', 2, '2026-01-17', '2026-01-19', 3],
    ['Install New Lights', 'LED upgrade in conference rooms', 'open', 'medium', 'Mike Johnson', 1, '2026-01-18', '2026-01-22', 8],
    ['Carpet Replacement', 'Replace worn carpet in lobby', 'open', 'low', 'Jane Doe', 3, '2026-01-12', '2026-01-30', 20],
    ['Security Camera Setup', 'Install cameras in parking lot', 'completed', 'medium', 'Sarah Williams', 1, '2026-01-08', '2026-01-12', 10],
  ]

  for (const wo of workOrders) {
    insert.run(...wo)
  }

  logger.info('[Seed] work_orders seeded (8 records)')
}

function seedCustomers(db: any): void {
  const count = db.prepare('SELECT COUNT(*) as count FROM customers').get().count
  if (count > 0) {
    logger.info('[Seed] customers already seeded')
    return
  }

  const insert = db.prepare(`
    INSERT INTO customers (name, email, phone, company, tier, created_date, total_orders, lifetime_value)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const customers = [
    ['Acme Corporation', 'contact@acme.com', '555-0100', 'Acme Corp', 'platinum', '2025-01-15', 45, 125000],
    ['TechStart Inc', 'hello@techstart.io', '555-0200', 'TechStart', 'gold', '2025-03-20', 28, 75000],
    ['Global Industries', 'info@globalind.com', '555-0300', 'Global Industries LLC', 'silver', '2025-06-10', 15, 35000],
    ['SmallBiz Co', 'owner@smallbiz.com', '555-0400', 'SmallBiz', 'bronze', '2025-09-05', 7, 12000],
    ['Enterprise Solutions', 'sales@entsolutions.com', '555-0500', 'Enterprise Solutions', 'platinum', '2024-11-12', 67, 210000],
  ]

  for (const customer of customers) {
    insert.run(...customer)
  }

  logger.info('[Seed] customers seeded (5 records)')
}

function seedProducts(db: any): void {
  const count = db.prepare('SELECT COUNT(*) as count FROM products').get().count
  if (count > 0) {
    logger.info('[Seed] products already seeded')
    return
  }

  const insert = db.prepare(`
    INSERT INTO products (name, sku, category_id, description, price, cost, stock, unit, created_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const products = [
    ['Industrial Valve', 'VAL-001', 1, 'High-pressure industrial valve', 299.99, 150.00, 45, 'unit', '2025-01-10'],
    ['Hydraulic Pump', 'PMP-102', 1, 'Heavy-duty hydraulic pump', 1299.99, 650.00, 12, 'unit', '2025-02-15'],
    ['Safety Helmet', 'SAF-200', 2, 'OSHA-compliant safety helmet', 29.99, 12.00, 200, 'unit', '2025-01-05'],
    ['Work Gloves', 'SAF-201', 2, 'Cut-resistant work gloves', 19.99, 8.00, 350, 'pair', '2025-01-05'],
    ['LED Floodlight', 'LGT-300', 3, '150W LED floodlight', 89.99, 45.00, 78, 'unit', '2025-03-20'],
    ['Circuit Breaker', 'ELC-400', 4, '20A circuit breaker', 45.99, 20.00, 120, 'unit', '2025-02-10'],
    ['Paint Sprayer', 'TOL-500', 5, 'Professional paint sprayer', 249.99, 125.00, 15, 'unit', '2025-04-01'],
    ['Drill Bit Set', 'TOL-501', 5, '20-piece drill bit set', 39.99, 15.00, 95, 'set', '2025-01-20'],
  ]

  for (const product of products) {
    insert.run(...product)
  }

  logger.info('[Seed] products seeded (8 records)')
}

function seedEmployees(db: any): void {
  const count = db.prepare('SELECT COUNT(*) as count FROM employees').get().count
  if (count > 0) {
    logger.info('[Seed] employees already seeded')
    return
  }

  const insert = db.prepare(`
    INSERT INTO employees (first_name, last_name, email, role, department_id, hire_date, phone)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)

  const employees = [
    ['John', 'Smith', 'john.smith@company.com', 'Technician', 1, '2023-04-15', '555-1001'],
    ['Jane', 'Doe', 'jane.doe@company.com', 'Senior Technician', 1, '2022-01-10', '555-1002'],
    ['Mike', 'Johnson', 'mike.johnson@company.com', 'Electrician', 2, '2023-08-20', '555-1003'],
    ['Sarah', 'Williams', 'sarah.williams@company.com', 'Project Manager', 3, '2021-05-12', '555-1004'],
    ['David', 'Brown', 'david.brown@company.com', 'Sales Representative', 4, '2024-02-01', '555-1005'],
    ['Emily', 'Davis', 'emily.davis@company.com', 'Customer Support', 5, '2023-11-15', '555-1006'],
  ]

  for (const employee of employees) {
    insert.run(...employee)
  }

  logger.info('[Seed] employees seeded (6 records)')
}

function seedDepartments(db: any): void {
  const count = db.prepare('SELECT COUNT(*) as count FROM departments').get().count
  if (count > 0) {
    logger.info('[Seed] departments already seeded')
    return
  }

  const insert = db.prepare(`
    INSERT INTO departments (name, description, budget, created_date)
    VALUES (?, ?, ?, ?)
  `)

  const departments = [
    ['Maintenance', 'Facility maintenance and repairs', 250000, '2020-01-01'],
    ['Electrical', 'Electrical systems and installations', 180000, '2020-01-01'],
    ['Operations', 'Daily operations management', 500000, '2020-01-01'],
    ['Sales', 'Sales and business development', 300000, '2020-01-01'],
    ['Customer Support', 'Customer service and support', 150000, '2020-01-01'],
  ]

  for (const dept of departments) {
    insert.run(...dept)
  }

  logger.info('[Seed] departments seeded (5 records)')
}

function seedCategories(db: any): void {
  const count = db.prepare('SELECT COUNT(*) as count FROM categories').get().count
  if (count > 0) {
    logger.info('[Seed] categories already seeded')
    return
  }

  const insert = db.prepare(`
    INSERT INTO categories (name, description, parent_id)
    VALUES (?, ?, ?)
  `)

  const categories = [
    ['Industrial Equipment', 'Heavy machinery and industrial equipment', null],
    ['Safety Equipment', 'Personal protective equipment and safety gear', null],
    ['Lighting', 'Lighting fixtures and bulbs', null],
    ['Electrical', 'Electrical components and supplies', null],
    ['Tools', 'Hand and power tools', null],
  ]

  for (const category of categories) {
    insert.run(...category)
  }

  logger.info('[Seed] categories seeded (5 records)')
}
