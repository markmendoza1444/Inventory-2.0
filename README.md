# Inventory Management System

This project contains two versions of the inventory system:

1.  **Stable Version (Official Theme)**:
    -   Located in `backend/` (Server) and `inventory-system/inventory-static/` (Frontend).
    -   Runs on **Port 3000**.
    -   Features the "Navy Blue" official theme.

2.  **Modern Version (Next.js)**:
    -   Located in `inventory-system/`.
    -   Under active development.

## How to Run in VS Code

I have configured VS Code to run this project easily.

1.  Open this folder (`Inventory 2.0`) in VS Code.
2.  Go to the **Run and Debug** tab (Sidebar icon with a play button and bug).
3.  Select **"Start Inventory Server (Stable Version)"** from the dropdown at the top.
4.  Click the green **Play** button.

The server will start, and you can access the app at:
[http://localhost:3000](http://localhost:3000)

## Troubleshooting

-   **Port 3000 in use**: If you see an error about port 3000 being busy, open a terminal and run `npx kill-port 3000` (or manually kill the node process).
-   **Dependencies**: If it's your first time running, make sure to run `npm install` in the `backend` folder.
