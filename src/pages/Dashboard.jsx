import React, { useEffect, useMemo, useState } from "react";
import "./Dashboard.css";
import { api } from "../utils/api";

const BRANCHES = [
  "Khamla",
  "Narendra Nagar",
  "Nandanvan",
  "Medical",
  "Manewada",
];

function formatRelativeDate(dateValue) {
  if (!dateValue) return "";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return dateValue;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const movementDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const difference = Math.floor(
    (today.getTime() - movementDay.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (difference === 0) return "Today";
  if (difference === 1) return "Yesterday";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

function Dashboard() {
  const [items, setItems] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [returns, setReturns] = useState([]);
  const [branchStock, setBranchStock] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);

  // LOAD DATA FROM MYSQL BACKEND
  const loadDashboardData = async () => {
    setLoading(true);

    try {
      const results = await Promise.allSettled([
        api.get("/items"),
        api.get("/purchases"),
        api.get("/dispatches"),
        api.get("/returns"),
        api.get("/branch-stock"),
        api.get("/requirements"),
      ]);

      const getData = (result, name) => {
        if (result.status === "fulfilled") {
          return Array.isArray(result.value) ? result.value : [];
        }

        console.error(`Unable to load ${name}:`, result.reason);
        return [];
      };

      setItems(getData(results[0], "items"));
      setPurchases(getData(results[1], "purchases"));
      setDispatches(getData(results[2], "dispatches"));
      setReturns(getData(results[3], "returns"));
      setBranchStock(getData(results[4], "branch stock"));
      setRequirements(getData(results[5], "requirements"));
    } catch (error) {
      console.error("Dashboard loading error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // TOTAL ITEMS
  const totalItems = items.length;

  // TOTAL CENTRAL STOCK
  const totalStock = useMemo(() => {
    return items.reduce(
      (total, item) => total + (Number(item.quantity) || 0),
      0,
    );
  }, [items]);

  // LOW STOCK
  const lowStockItems = useMemo(() => {
    return items
      .filter((item) => {
        const quantity = Number(item.quantity) || 0;
        const minimumStock = Number(item.minimumStock) || 0;

        return minimumStock > 0 && quantity < minimumStock;
      })
      .sort((a, b) => (Number(a.quantity) || 0) - (Number(b.quantity) || 0));
  }, [items]);

  // PENDING REQUIREMENTS
  const pendingRequirements = useMemo(() => {
    return requirements.filter(
      (requirement) =>
        String(requirement.status || "").toLowerCase() === "pending",
    );
  }, [requirements]);

  // BRANCH STOCK
  const branchSummary = useMemo(() => {
    return BRANCHES.map((branch) => {
      const records = branchStock.filter((record) => record.branch === branch);

      const totalQuantity = records.reduce(
        (total, record) => total + (Number(record.quantity) || 0),
        0,
      );

      return { branch, totalQuantity };
    });
  }, [branchStock]);

  // RECENT TRANSACTIONS
  const recentMovements = useMemo(() => {
    const purchaseRows = purchases.map((purchase, index) => ({
      id: `purchase-${purchase.id || index}`,
      itemName: purchase.itemName || "Unknown Item",
      type: "Purchase",
      branch: "Central Stock",
      quantity: Math.abs(Number(purchase.quantity) || 0),
      icon: "↓",
      iconClass: "purchase",
      quantityClass: "positive",
      date: purchase.date || "",
    }));

    const dispatchRows = dispatches.flatMap((dispatch, index) =>
      (dispatch.items || []).map((item, itemIndex) => ({
        id: `dispatch-${dispatch.id || index}-${item.id || itemIndex}`,
        itemName: item.itemName || "Unknown Item",
        type: "Issued",
        branch: dispatch.branch || "Branch",
        quantity: -Math.abs(Number(item.quantity) || 0),
        icon: "↑",
        iconClass: "issue",
        quantityClass: "negative",
        date: dispatch.date || "",
      })),
    );

    const returnRows = returns.map((record, index) => ({
      id: `return-${record.id || index}`,
      itemName: record.itemName || "Unknown Item",
      type: "Returned",
      branch: record.branch || "Central Stock",
      quantity: Math.abs(Number(record.quantity) || 0),
      icon: "↩",
      iconClass: "return",
      quantityClass: "positive",
      date: record.date || "",
    }));

    return [...purchaseRows, ...dispatchRows, ...returnRows]
      .sort((a, b) => {
        const dateA = new Date(a.date).getTime() || 0;
        const dateB = new Date(b.date).getTime() || 0;
        return dateB - dateA;
      })
      .slice(0, 5);
  }, [purchases, dispatches, returns]);

  return (
    <div className="dashboard">
      {/* PAGE HEADER */}
      <div className="dashboard-header">
        <div>
          <h1>Good Morning, Admin 👋</h1>
          <p>Here's what's happening with your Millennium Kidss stock today.</p>
        </div>

        <div className="dashboard-date">
          📅{" "}
          {new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </div>
      </div>

      {loading && <p>Loading dashboard data...</p>}

      {/* STATISTICS CARDS */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon green">📦</div>
          <div className="stat-content">
            <span>Total Items</span>
            <h2>{totalItems.toLocaleString("en-IN")}</h2>
            <small>Items in inventory</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">📊</div>
          <div className="stat-content">
            <span>Total Stock</span>
            <h2>{totalStock.toLocaleString("en-IN")}</h2>
            <small>Available quantity</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">📝</div>
          <div className="stat-content">
            <span>Pending Requests</span>
            <h2>{pendingRequirements.length}</h2>
            <small>Need your attention</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon red">⚠️</div>
          <div className="stat-content">
            <span>Low Stock</span>
            <h2>{lowStockItems.length}</h2>
            <small>Items need restocking</small>
          </div>
        </div>
      </div>

      {/* MAIN DASHBOARD GRID */}
      <div className="dashboard-grid">
        {/* RECENT TRANSACTIONS */}
        <div className="dashboard-card transactions-card">
          <div className="card-header">
            <div>
              <h3>Recent Stock Movements</h3>
              <p>Latest inventory transactions</p>
            </div>
            <button className="view-btn">View All</button>
          </div>

          <div className="transaction-list">
            {recentMovements.length > 0 ? (
              recentMovements.map((movement) => (
                <div className="transaction-row" key={movement.id}>
                  <div className={`transaction-icon ${movement.iconClass}`}>
                    {movement.icon}
                  </div>

                  <div className="transaction-info">
                    <strong>{movement.itemName}</strong>
                    <span>
                      {movement.type} • {movement.branch}
                    </span>
                  </div>

                  <div className={`transaction-qty ${movement.quantityClass}`}>
                    {movement.quantity > 0 ? "+" : ""}
                    {movement.quantity.toLocaleString("en-IN")}
                  </div>

                  <div className="transaction-date">
                    {formatRelativeDate(movement.date)}
                  </div>
                </div>
              ))
            ) : (
              <div className="transaction-row">
                <div className="transaction-info">
                  <strong>No stock movements yet</strong>
                  <span>Purchases, issues and returns will appear here.</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* LOW STOCK */}
        <div className="dashboard-card">
          <div className="card-header">
            <div>
              <h3>Low Stock Alert</h3>
              <p>Items that need attention</p>
            </div>
            <span className="alert-count">{lowStockItems.length}</span>
          </div>

          <div className="low-stock-list">
            {lowStockItems.length > 0 ? (
              lowStockItems.slice(0, 4).map((item) => (
                <div className="low-stock-item" key={item.id}>
                  <div className="item-info">
                    <strong>{item.name}</strong>
                    <span>{item.category}</span>
                  </div>

                  <div className="stock-level">
                    <strong>
                      {Number(item.quantity || 0).toLocaleString("en-IN")}
                    </strong>
                    <span>Left</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="low-stock-item">
                <div className="item-info">
                  <strong>All stock levels are healthy</strong>
                  <span>No items below minimum stock</span>
                </div>
              </div>
            )}
          </div>

          <button className="full-width-btn">View Low Stock Items</button>
        </div>
      </div>

      {/* BOTTOM GRID */}
      <div className="bottom-grid">
        {/* BRANCH STOCK */}
        <div className="dashboard-card">
          <div className="card-header">
            <div>
              <h3>Branch Stock</h3>
              <p>Current stock by branch</p>
            </div>
            <button className="view-btn">View All</button>
          </div>

          <div className="branch-list">
            {branchSummary.map((branch) => (
              <div className="branch-row" key={branch.branch}>
                <div className="branch-name">
                  <div className="branch-icon">🏫</div>
                  <div>
                    <strong>{branch.branch}</strong>
                    <span>Branch</span>
                  </div>
                </div>

                <div className="branch-stock">
                  {branch.totalQuantity.toLocaleString("en-IN")}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PENDING REQUIREMENTS */}
        <div className="dashboard-card">
          <div className="card-header">
            <div>
              <h3>Pending Requirements</h3>
              <p>Latest branch requests</p>
            </div>
            <span className="pending-badge">
              {pendingRequirements.length} Pending
            </span>
          </div>

          <div className="requirement-list">
            {pendingRequirements.length > 0 ? (
              pendingRequirements.slice(0, 5).map((requirement) => (
                <div className="requirement-row" key={requirement.id}>
                  <div className="requirement-info">
                    <strong>{requirement.itemName || "Requested Item"}</strong>
                    <span>
                      {requirement.branch} • Qty:{" "}
                      {requirement.requiredQuantity || 0}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="requirement-row">
                <div className="requirement-info">
                  <strong>No pending requirements</strong>
                  <span>Branch requirements will appear here.</span>
                </div>
              </div>
            )}
          </div>

          <button className="full-width-btn">Manage Requirements</button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
