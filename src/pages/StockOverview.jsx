import React, { useEffect, useState } from "react";
import "./StockOverview.css";

import { api } from "../utils/api";

const CATEGORIES = ["Stationery", "Cleaning", "Student", "Office"];

const createSizeRow = () => ({
  size: "",
  quantity: "",
});

const emptyForm = {
  name: "",
  category: "Stationery",
  unit: "Pieces",
  sizes: [createSizeRow()],
  minimumStock: 0,
};

function normalizeCategory(category) {
  const value = String(category || "")
    .trim()
    .toLowerCase();

  if (value === "stationery") return "Stationery";
  if (value.includes("clean")) return "Cleaning";

  if (
    value === "student" ||
    value.includes("learning") ||
    value.includes("art & craft") ||
    value.includes("toy")
  ) {
    return "Student";
  }

  if (
    value === "office" ||
    value.includes("furniture") ||
    value.includes("kitchen") ||
    value === "other"
  ) {
    return "Office";
  }

  return "Office";
}

function readItemsFromStorage() {
  return getItems().map((item) => ({
    ...item,
    category: normalizeCategory(item.category),
    size: item.size || "",
    quantity: Number(item.quantity) || 0,
    minimumStock: Number(item.minimumStock) || 0,
  }));
}

function getProductKey(item) {
  return `${String(item.name || "")
    .trim()
    .toLowerCase()}__${normalizeCategory(item.category)}`;
}

function normalizeSize(size) {
  return String(size || "")
    .trim()
    .toLowerCase();
}

export default function StockOverview() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // useEffect(() => {
  //   const refreshItems = () => setItems(readItemsFromStorage());

  //   const handleStorage = (event) => {
  //     if (event.key === STORAGE_KEY) refreshItems();
  //   };

  //   window.addEventListener("stockUpdated", refreshItems);
  //   window.addEventListener("focus", refreshItems);
  //   window.addEventListener("storage", handleStorage);

  //   return () => {
  //     window.removeEventListener("stockUpdated", refreshItems);
  //     window.removeEventListener("focus", refreshItems);
  //     window.removeEventListener("storage", handleStorage);
  //   };
  // }, []);

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    try {
      const data = await api.get("/items");

      setItems(
        data.map((item) => ({
          ...item,
          category: normalizeCategory(item.category),
          size: item.size || "",
          quantity: Number(item.quantity) || 0,
          minimumStock: Number(item.minimumStock) || 0,
        })),
      );
    } catch (error) {
      console.error("Error loading items:", error);
      alert("Unable to load items from the server.");
    } finally {
      setLoading(false);
    }
  };

  const groupedItems = Object.values(
    items.reduce((groups, item) => {
      const key = getProductKey(item);

      if (!groups[key]) {
        groups[key] = {
          key,
          name: item.name,
          category: item.category,
          unit: item.unit || "Pieces",
          variants: [],
          totalQuantity: 0,
        };
      }

      groups[key].variants.push(item);
      groups[key].totalQuantity += Number(item.quantity) || 0;

      return groups;
    }, {}),
  );

  const filteredItems = groupedItems.filter((group) => {
    const searchText = search.trim().toLowerCase();
    const sizeText = group.variants
      .map((variant) => variant.size || "Standard")
      .join(" ");

    const matchesSearch =
      `${group.name} ${group.category} ${group.unit} ${sizeText}`
        .toLowerCase()
        .includes(searchText);

    const matchesCategory =
      selectedCategory === "All" || group.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const openAddForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      sizes: [createSizeRow()],
    });
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);

    setForm({
      name: item.name || "",
      category: normalizeCategory(item.category),
      unit: item.unit || "Pieces",
      sizes: [
        {
          size: item.size || "",
          quantity: String(Number(item.quantity) || 0),
        },
      ],
      minimumStock: Number(item.minimumStock) || 0,
    });

    setShowForm(true);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSizeChange = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      sizes: previous.sizes.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    }));
  };

  const addSizeRow = () => {
    setForm((previous) => ({
      ...previous,
      sizes: [...previous.sizes, createSizeRow()],
    }));
  };

  const removeSizeRow = (index) => {
    setForm((previous) => ({
      ...previous,
      sizes: previous.sizes.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  // const handleSubmit = (event) => {
  //   event.preventDefault();

  //   const itemName = form.name.trim();

  //   if (!itemName) {
  //     alert("Please enter an item name.");
  //     return;
  //   }

  //   if (!form.sizes.length) {
  //     alert("Please add at least one size and quantity.");
  //     return;
  //   }

  //   const preparedSizes = form.sizes.map((row) => ({
  //     size: String(row.size || "").trim(),
  //     quantity: Number(row.quantity),
  //   }));

  //   if (
  //     preparedSizes.some(
  //       (row) =>
  //         row.quantity === "" ||
  //         !Number.isFinite(row.quantity) ||
  //         row.quantity < 0,
  //     )
  //   ) {
  //     alert("Please enter a valid quantity for every size.");
  //     return;
  //   }

  //   const sizeKeys = preparedSizes.map((row) => normalizeSize(row.size));

  //   if (new Set(sizeKeys).size !== sizeKeys.length) {
  //     alert("You have entered the same size more than once.");
  //     return;
  //   }

  //   const minimumStock = Math.max(0, Number(form.minimumStock) || 0);
  //   const currentItems = readItemsFromStorage();

  //   if (editingId !== null) {
  //     const editedSize = preparedSizes[0];

  //     const duplicate = currentItems.find(
  //       (item) =>
  //         String(item.id) !== String(editingId) &&
  //         String(item.name || "")
  //           .trim()
  //           .toLowerCase() === itemName.toLowerCase() &&
  //         normalizeCategory(item.category) === form.category &&
  //         normalizeSize(item.size) === normalizeSize(editedSize.size),
  //     );

  //     if (duplicate) {
  //       alert(
  //         `Size "${editedSize.size || "Standard"}" already exists for this product.`,
  //       );
  //       return;
  //     }

  //     const updatedItems = currentItems.map((item) =>
  //       String(item.id) === String(editingId)
  //         ? {
  //             ...item,
  //             name: itemName,
  //             category: form.category,
  //             unit: form.unit,
  //             size: editedSize.size,
  //             quantity: editedSize.quantity,
  //             minimumStock,
  //           }
  //         : item,
  //     );

  //     if (!saveItems(updatedItems)) {
  //       alert("Unable to save changes. Please try again.");
  //       return;
  //     }

  //     setItems(updatedItems);
  //   } else {
  //     const newVariants = preparedSizes.map((row) => ({
  //       name: itemName,
  //       category: form.category,
  //       size: row.size,
  //     }));

  //     const duplicate = newVariants.find((newItem) =>
  //       currentItems.some(
  //         (existingItem) =>
  //           String(existingItem.name || "")
  //             .trim()
  //             .toLowerCase() === newItem.name.toLowerCase() &&
  //           normalizeCategory(existingItem.category) === newItem.category &&
  //           normalizeSize(existingItem.size) === normalizeSize(newItem.size),
  //       ),
  //     );

  //     if (duplicate) {
  //       alert(
  //         `Size "${duplicate.size || "Standard"}" already exists for "${itemName}". Please edit the existing item or use Add Stock to increase its quantity.`,
  //       );
  //       return;
  //     }

  //     const newItems = preparedSizes.map((row, index) => ({
  //       id: Date.now() + index,
  //       name: itemName,
  //       category: form.category,
  //       unit: form.unit,
  //       size: row.size,
  //       quantity: row.quantity,
  //       minimumStock,
  //     }));

  //     const updatedItems = [...currentItems, ...newItems];

  //     if (!saveItems(updatedItems)) {
  //       alert("Unable to save items. Please try again.");
  //       return;
  //     }

  //     setItems(updatedItems);
  //   }

  //   setForm({
  //     ...emptyForm,
  //     sizes: [createSizeRow()],
  //   });
  //   setEditingId(null);
  //   setShowForm(false);
  // };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const itemName = form.name.trim();

    if (!itemName) {
      alert("Please enter an item name.");
      return;
    }

    if (!form.sizes.length) {
      alert("Please add at least one size and quantity.");
      return;
    }

    const preparedSizes = form.sizes.map((row) => ({
      size: String(row.size || "").trim(),
      quantity: Number(row.quantity),
    }));

    if (
      preparedSizes.some(
        (row) => !Number.isFinite(row.quantity) || row.quantity < 0,
      )
    ) {
      alert("Please enter a valid quantity for every size.");
      return;
    }

    const sizeKeys = preparedSizes.map((row) => normalizeSize(row.size));

    if (new Set(sizeKeys).size !== sizeKeys.length) {
      alert("You have entered the same size more than once.");
      return;
    }

    const minimumStock = Math.max(0, Number(form.minimumStock) || 0);

    try {
      if (editingId !== null) {
        const editedSize = preparedSizes[0];

        await api.put(`/items/${editingId}`, {
          name: itemName,
          category: form.category,
          unit: form.unit,
          size: editedSize.size,
          quantity: editedSize.quantity,
          minimumStock,
        });
      } else {
        for (const row of preparedSizes) {
          await api.post("/items", {
            name: itemName,
            category: form.category,
            unit: form.unit,
            size: row.size,
            quantity: row.quantity,
            minimumStock,
          });
        }
      }

      await loadItems();

      setForm({
        ...emptyForm,
        sizes: [createSizeRow()],
      });

      setEditingId(null);
      setShowForm(false);

      alert(
        editingId !== null
          ? "Item updated successfully!"
          : "Items added successfully!",
      );
    } catch (error) {
      console.error("Error saving item:", error);
      alert("Unable to save item. Please check your backend.");
    }
  };

  // const handleDelete = (id) => {
  //   const item = items.find((stockItem) => String(stockItem.id) === String(id));

  //   if (!item) return;

  //   const confirmed = window.confirm(
  //     `Are you sure you want to delete "${item.name}" ${
  //       item.size ? `- Size ${item.size}` : ""
  //     } from Stock Overview?`,
  //   );

  //   if (!confirmed) return;

  //   const currentItems = readItemsFromStorage();
  //   const updatedItems = currentItems.filter(
  //     (stockItem) => String(stockItem.id) !== String(id),
  //   );

  //   if (!saveItems(updatedItems)) {
  //     alert("Unable to delete item. Please try again.");
  //     return;
  //   }

  //   setItems(updatedItems);
  // };

  const handleDelete = async (id) => {
    const item = items.find((stockItem) => String(stockItem.id) === String(id));

    if (!item) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.name}" ${
        item.size ? `- Size ${item.size}` : ""
      } from Stock Overview?`,
    );

    if (!confirmed) return;

    try {
      await api.delete(`/items/${id}`);
      await loadItems();
      alert("Item deleted successfully!");
    } catch (error) {
      console.error("Error deleting item:", error);
      alert("Unable to delete item. Please try again.");
    }
  };

  const cancelForm = () => {
    setForm({
      ...emptyForm,
      sizes: [createSizeRow()],
    });
    setEditingId(null);
    setShowForm(false);
  };

  const lowStockCount = items.filter(
    (item) =>
      Number(item.minimumStock) > 0 &&
      Number(item.quantity) < Number(item.minimumStock),
  ).length;

  const totalQuantity = items.reduce(
    (total, item) => total + (Number(item.quantity) || 0),
    0,
  );

  return (
    <div className="stock-overview">
      <div className="stock-page-header">
        <div>
          <h1>Stock Overview</h1>
          <p>Manage and organise your inventory items.</p>
        </div>

        <button className="stock-add-button" onClick={openAddForm}>
          + Add New Item
        </button>
      </div>

      <div className="stock-summary-grid">
        <div className="stock-summary-card">
          <span>Total Products</span>
          <strong>{groupedItems.length}</strong>
        </div>

        <div className="stock-summary-card">
          <span>Categories</span>
          <strong>{new Set(items.map((item) => item.category)).size}</strong>
        </div>

        <div className="stock-summary-card">
          <span>Low Stock Variants</span>
          <strong>{lowStockCount}</strong>
        </div>

        <div className="stock-summary-card">
          <span>Total Stock Quantity</span>
          <strong>{totalQuantity}</strong>
        </div>
      </div>

      {showForm && (
        <div className="stock-form-card">
          <h2>{editingId !== null ? "Edit Item" : "Add New Item"}</h2>

          <form onSubmit={handleSubmit}>
            <div className="stock-form-grid">
              <div className="stock-form-field">
                <label htmlFor="stock-item-name">Item Name *</label>
                <input
                  id="stock-item-name"
                  name="name"
                  value={form.name}
                  onChange={handleFormChange}
                  placeholder="e.g. Sweater"
                  required
                />
              </div>

              <div className="stock-form-field">
                <label htmlFor="stock-item-category">Category *</label>
                <select
                  id="stock-item-category"
                  name="category"
                  value={form.category}
                  onChange={handleFormChange}
                  required
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="stock-form-field">
                <label htmlFor="stock-item-unit">Unit *</label>
                <select
                  id="stock-item-unit"
                  name="unit"
                  value={form.unit}
                  onChange={handleFormChange}
                  required
                >
                  <option value="Pieces">Pieces</option>
                  <option value="Packets">Packets</option>
                  <option value="Boxes">Boxes</option>
                  <option value="Bottles">Bottles</option>
                  <option value="Sets">Sets</option>
                  <option value="Pairs">Pairs</option>
                  <option value="Rolls">Rolls</option>
                  <option value="Kg">Kg</option>
                  <option value="Litres">Litres</option>
                </select>
              </div>

              <div className="stock-form-field">
                <label htmlFor="stock-minimum">Minimum Quantity *</label>
                <input
                  id="stock-minimum"
                  type="number"
                  name="minimumStock"
                  min="0"
                  step="any"
                  value={form.minimumStock}
                  onChange={handleFormChange}
                />
              </div>
            </div>

            <div className="stock-size-section">
              <div className="stock-size-heading">
                <div>
                  <h3>Size / Variant & Quantity</h3>
                  <p>Add each size with its available quantity.</p>
                </div>

                {editingId === null && (
                  <button
                    type="button"
                    className="stock-add-size-button"
                    onClick={addSizeRow}
                  >
                    + Add Another Size
                  </button>
                )}
              </div>

              {(form.sizes || [createSizeRow()]).map((row, index) => (
                <div className="stock-size-row" key={index}>
                  <div className="stock-form-field">
                    <label htmlFor={`stock-size-${index}`}>
                      Size / Variant {index + 1}
                    </label>
                    <input
                      id={`stock-size-${index}`}
                      value={row.size}
                      onChange={(event) =>
                        handleSizeChange(index, "size", event.target.value)
                      }
                      placeholder="e.g. 20, 22, Small, Large"
                    />
                  </div>

                  <div className="stock-form-field">
                    <label htmlFor={`stock-quantity-${index}`}>
                      Quantity *
                    </label>
                    <input
                      id={`stock-quantity-${index}`}
                      type="number"
                      min="0"
                      step="any"
                      value={row.quantity}
                      onChange={(event) =>
                        handleSizeChange(index, "quantity", event.target.value)
                      }
                      placeholder="Enter quantity"
                      required
                    />
                  </div>

                  {editingId === null && form.sizes.length > 1 && (
                    <button
                      type="button"
                      className="stock-remove-size-button"
                      onClick={() => removeSizeRow(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="stock-form-actions">
              <button
                type="button"
                className="stock-cancel-button"
                onClick={cancelForm}
              >
                Cancel
              </button>

              <button type="submit" className="stock-add-button">
                {editingId !== null ? "Update Item" : "Save All Sizes"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="stock-table-card">
        <div className="stock-table-heading">
          <div>
            <h2>Registered Items</h2>
            <p>Products are grouped together with their size-wise stock.</p>
          </div>

          <div className="stock-table-filters">
            <select
              className="stock-category-filter"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              aria-label="Filter items by category"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <input
              type="search"
              list="stock-search-options"
              className="stock-search-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search items or sizes..."
              aria-label="Search items"
            />

            <datalist id="stock-search-options">
              {items.map((item) => (
                <option
                  key={`item-${item.id}`}
                  value={`${item.name} ${item.size || ""}`.trim()}
                />
              ))}

              {CATEGORIES.map((category) => (
                <option key={`category-${category}`} value={category} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="stock-table-wrapper">
          <table className="stock-table">
            <thead>
              <tr>
                <th>Sr. No.</th>
                <th>Item Name</th>
                <th>Category</th>
                <th>Size-wise Quantity</th>
                <th>Total Quantity</th>
              </tr>
            </thead>

            <tbody>
              {filteredItems.length > 0 ? (
                filteredItems.map((group, index) => (
                  <tr key={group.key}>
                    <td>{index + 1}</td>

                    <td className="stock-item-name">{group.name}</td>

                    <td>
                      <span className="stock-category-tag">
                        {group.category}
                      </span>
                    </td>

                    <td>
                      <div className="stock-variant-list">
                        {group.variants.map((variant) => (
                          <div className="stock-variant-row" key={variant.id}>
                            <span className="stock-variant-label">
                              {variant.size
                                ? `Size ${variant.size}`
                                : "Standard"}
                            </span>

                            <strong>
                              {Number(variant.quantity) || 0}{" "}
                              {variant.unit || "Pieces"}
                            </strong>

                            <div className="stock-row-actions">
                              <button
                                type="button"
                                className="stock-edit-button"
                                onClick={() => openEditForm(variant)}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="stock-delete-button"
                                onClick={() => handleDelete(variant.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>

                    <td>
                      <strong>
                        {group.totalQuantity} {group.unit}
                      </strong>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="stock-empty-state">
                    No items found. Try another search or category.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="stock-table-footer">
          Showing {filteredItems.length} of {groupedItems.length} products
        </div>
      </div>
    </div>
  );
}
