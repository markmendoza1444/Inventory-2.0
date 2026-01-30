const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

// Logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Serve static files from the frontend directory
app.use(express.static(path.join(__dirname, '../inventory-system/inventory-static')));

app.get('/api/ping', (req, res) => res.send('pong'));

// --- ITEMS ---

// GET /api/items
app.get('/api/items', async (req, res) => {
    try {
        const items = await prisma.item.findMany({
            include: { parts: true }
        });
        const formattedItems = items.map(item => ({
            ...item,
            parts: item.parts.map(p => p.name)
        }));
        res.json(formattedItems);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch items' });
    }
});

// POST /api/items
app.post('/api/items', async (req, res) => {
    const { id, name, category, parts, status, createdAt } = req.body;
    try {
        const newItem = await prisma.item.create({
            data: {
                id: id || new Date().toISOString(),
                name,
                category,
                status: status || 'Received',
                createdAt: createdAt ? new Date(createdAt) : undefined,
                parts: {
                    create: (parts || []).map(partName => ({ name: partName }))
                }
            },
            include: { parts: true }
        });
        res.json({
            ...newItem,
            parts: newItem.parts.map(p => p.name)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create item' });
    }
});

// PUT /api/items/:id
app.put('/api/items/:id', async (req, res) => {
    const { id } = req.params;
    const { name, category, parts, status, id: newId } = req.body;
    
    try {
        if (newId && newId !== id) {
            // ID change requested: Transactional Create New + Delete Old
            const result = await prisma.$transaction(async (tx) => {
                // Create new item with new ID
                const created = await tx.item.create({
                    data: {
                        id: newId,
                        name,
                        category,
                        status,
                        parts: {
                            create: (parts || []).map(partName => ({ name: partName }))
                        }
                    },
                    include: { parts: true }
                });
                // Delete old item
                await tx.item.delete({ where: { id } });
                return created;
            });
            
            res.json({
                ...result,
                parts: result.parts.map(p => p.name)
            });
        } else {
            // Standard update
            const updatedItem = await prisma.item.update({
                where: { id },
                data: {
                    name,
                    category,
                    status,
                    parts: {
                        deleteMany: {},
                        create: (parts || []).map(partName => ({ name: partName }))
                    }
                },
                include: { parts: true }
            });
            res.json({
                ...updatedItem,
                parts: updatedItem.parts.map(p => p.name)
            });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update item' });
    }
});

// DELETE /api/items/:id
app.delete('/api/items/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.item.delete({ where: { id } });
        res.json({ message: 'Item deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete item' });
    }
});


// --- CATEGORIES ---

// GET /api/categories
app.get('/api/categories', async (req, res) => {
    try {
        const categories = await prisma.category.findMany();
        res.json(categories.map(c => c.name));
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// POST /api/categories
app.post('/api/categories', async (req, res) => {
    const { name } = req.body;
    try {
        const newCategory = await prisma.category.create({
            data: { name }
        });
        res.json(newCategory);
    } catch (error) {
        if (error.code === 'P2002') {
             res.status(400).json({ error: 'Category already exists' });
        } else {
             console.error(error);
             res.status(500).json({ error: 'Failed to create category' });
        }
    }
});

// DELETE /api/categories/:name
app.delete('/api/categories/:name', async (req, res) => {
    const { name } = req.params;
    try {
        await prisma.category.delete({ where: { name } });
        res.json({ message: 'Category deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete category' });
    }
});

// --- SERVER START ---
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
}).on('error', (err) => {
    console.error('Server failed to start:', err);
});
