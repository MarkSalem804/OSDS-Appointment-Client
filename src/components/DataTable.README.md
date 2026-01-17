# DataTable Component

A reusable, feature-rich data table component built with Material-UI that can be used across different projects.

## Features

- ✅ **Sorting**: Click column headers to sort data (ascending/descending)
- ✅ **Pagination**: Built-in pagination with customizable rows per page
- ✅ **Search**: Built-in search functionality with custom search support
- ✅ **Loading States**: Shows loading spinner while data is being fetched
- ✅ **Empty States**: Displays custom message when no data is available
- ✅ **Custom Actions**: Support for action buttons per row
- ✅ **Custom Rendering**: Flexible column rendering with custom components
- ✅ **Responsive**: Works well on different screen sizes

## Installation

Make sure you have Material-UI installed:

```bash
npm install @mui/material @emotion/react @emotion/styled
```

## Basic Usage

```jsx
import DataTable from "./components/DataTable";

const columns = [
  {
    id: "name",
    label: "Name",
    accessor: "name", // or use a function: (row) => row.name
  },
  {
    id: "email",
    label: "Email",
    accessor: "email",
  },
  {
    id: "status",
    label: "Status",
    accessor: "status",
    render: (row) => <Badge>{row.status}</Badge>, // Custom rendering
  },
];

const data = [
  { id: 1, name: "John Doe", email: "john@example.com", status: "active" },
  { id: 2, name: "Jane Smith", email: "jane@example.com", status: "inactive" },
];

function MyComponent() {
  const renderActions = (row) => (
    <div>
      <button onClick={() => handleEdit(row.id)}>Edit</button>
      <button onClick={() => handleDelete(row.id)}>Delete</button>
    </div>
  );

  return (
    <DataTable
      data={data}
      columns={columns}
      renderActions={renderActions}
      searchPlaceholder="Search users..."
    />
  );
}
```

## Props

| Prop                 | Type            | Default               | Description                                           |
| -------------------- | --------------- | --------------------- | ----------------------------------------------------- |
| `data`               | `Array`         | `[]`                  | Array of data objects to display                      |
| `columns`            | `Array`         | `[]`                  | Array of column configuration objects                 |
| `renderActions`      | `Function`      | `undefined`           | Function to render action buttons for each row        |
| `loading`            | `boolean`       | `false`               | Loading state                                         |
| `searchPlaceholder`  | `string`        | `"Search..."`         | Placeholder text for search input                     |
| `onSearch`           | `Function`      | `undefined`           | Custom search function `(row, searchTerm) => boolean` |
| `pagination`         | `boolean`       | `true`                | Enable/disable pagination                             |
| `rowsPerPageOptions` | `Array<number>` | `[5, 10, 25, 50]`     | Options for rows per page                             |
| `sortable`           | `boolean`       | `true`                | Enable/disable sorting                                |
| `emptyMessage`       | `string`        | `"No data available"` | Message to display when no data                       |
| `className`          | `string`        | `""`                  | Additional CSS classes                                |

## Column Configuration

Each column object can have the following properties:

| Property   | Type                            | Required | Description                                            |
| ---------- | ------------------------------- | -------- | ------------------------------------------------------ |
| `id`       | `string`                        | Yes      | Unique identifier for the column (used for sorting)    |
| `label`    | `string`                        | Yes      | Column header text                                     |
| `accessor` | `string \| Function`            | No       | Path to data or function to extract value              |
| `render`   | `Function`                      | No       | Custom render function `(row) => ReactNode`            |
| `align`    | `'left' \| 'center' \| 'right'` | No       | Text alignment (default: 'left')                       |
| `sortable` | `boolean`                       | No       | Enable/disable sorting for this column (default: true) |

## Examples

### Custom Search Function

```jsx
<DataTable
  data={users}
  columns={columns}
  onSearch={(row, searchTerm) => {
    // Custom search logic
    return (
      row.name.toLowerCase().includes(searchTerm) ||
      row.email.toLowerCase().includes(searchTerm) ||
      row.department?.name.toLowerCase().includes(searchTerm)
    );
  }}
  searchPlaceholder="Search by name, email, or department..."
/>
```

### Nested Data Access

```jsx
const columns = [
  {
    id: "user",
    label: "User",
    accessor: "user.name", // Access nested property
  },
  {
    id: "unit",
    label: "Unit",
    accessor: (row) => row.unit?.name || "N/A", // Use function for complex access
  },
];
```

### Disable Sorting for Specific Column

```jsx
const columns = [
  {
    id: "actions",
    label: "Actions",
    sortable: false, // This column won't be sortable
    render: (row) => <ActionButtons row={row} />,
  },
];
```

### Without Pagination

```jsx
<DataTable data={data} columns={columns} pagination={false} />
```

### Custom Empty Message

```jsx
<DataTable
  data={[]}
  columns={columns}
  emptyMessage="No users found. Click 'Add User' to create one."
/>
```

## Notes

- The `id` property in your data objects is used as the React key. If your data doesn't have an `id`, the component will use the array index.
- Sorting works with strings, numbers, and dates automatically.
- The search function searches across all columns by default, or you can provide a custom `onSearch` function.
- Material-UI theme will be applied automatically if you have a ThemeProvider set up.

## Styling

The component uses Tailwind CSS classes for some styling and Material-UI components. You can customize the appearance by:

1. Using Material-UI's `sx` prop (if needed, modify the component)
2. Adding custom CSS classes via the `className` prop
3. Using Material-UI theme customization
