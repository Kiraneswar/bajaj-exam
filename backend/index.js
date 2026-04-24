const express = require("express");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  next();
});

app.get("/bfhl", (req, res) => {
  res.status(200).json({ operation_code: 1 });
});

app.post("/bfhl", (req, res) => {
  try {
    let data = req.body.data || [];
    if (!Array.isArray(data)) {
      return res.status(400).json({ is_success: false, message: "Data must be an array" });
    }

    let valid = [];
    let duplicate = [];
    let invalid = [];

    let seen = new Set();

    for (let i = 0; i < data.length; i++) {
      let e = data[i].trim();

      if (!/^[A-Z]->[A-Z]$/.test(e) || e[0] === e[3]) {
        invalid.push(e);
      } else if (seen.has(e)) {
        if (!duplicate.includes(e)) duplicate.push(e);
      } else {
        seen.add(e);
        valid.push(e);
      }
    }

    let adj = {};
    let children = new Set();

    valid.forEach(e => {
      let parts = e.split("->");
      let u = parts[0];
      let v = parts[1];

      if (!adj[u]) adj[u] = [];
      if (!adj[v]) adj[v] = [];

      if (!children.has(v)) {
        adj[u].push(v);
        children.add(v);
      }
    });

    let nodes = Object.keys(adj);

    function checkCycle(node, visited, stack) {
      if (stack.has(node)) return true;
      if (visited.has(node)) return false;
      visited.add(node);
      stack.add(node);
      let list = adj[node] || [];
      for (let i = 0; i < list.length; i++) {
        if (checkCycle(list[i], visited, stack)) return true;
      }
      stack.delete(node);
      return false;
    }

    function makeTree(node) {
      let obj = {};
      let list = adj[node] || [];
      for (let i = 0; i < list.length; i++) {
        obj[list[i]] = makeTree(list[i]);
      }
      return obj;
    }

    function findDepth(node) {
      let list = adj[node] || [];
      if (list.length === 0) return 1;
      let max = 0;
      for (let i = 0; i < list.length; i++) {
        let d = findDepth(list[i]);
        if (d > max) max = d;
      }
      return 1 + max;
    }

    let result = [], total_trees = 0, total_cycles = 0, maxDepth = 0, bestRoot = "";
    let visitedGlobal = new Set();

    let roots = nodes.filter(n => !children.has(n)).sort();

    const processComponent = (r) => {
      if (visitedGlobal.has(r)) return;

      let visitedLocal = new Set();
      if (checkCycle(r, visitedLocal, new Set())) {
        result.push({ root: r, tree: {}, has_cycle: true });
        total_cycles++;
        visitedLocal.forEach(node => visitedGlobal.add(node));
      } else {
        let d = findDepth(r);
        result.push({ root: r, tree: { [r]: makeTree(r) }, depth: d });
        total_trees++;
        if (d > maxDepth || (d === maxDepth && (bestRoot === "" || r < bestRoot))) {
          maxDepth = d; bestRoot = r;
        }
        visitedLocal.forEach(node => visitedGlobal.add(node));
      }
    };

    roots.forEach(processComponent);

    let remainingNodes = nodes.filter(n => !visitedGlobal.has(n)).sort();
    while (remainingNodes.length > 0) {
      processComponent(remainingNodes[0]);
      remainingNodes = nodes.filter(n => !visitedGlobal.has(n)).sort();
    }

    res.json({
      user_id: "Kiraneswar_22102005",
      email_id: "kiraneswar999@gmail.com",
      college_roll_number: "AP23110010093",
      hierarchies: result,
      invalid_entries: invalid,
      duplicate_edges: duplicate,
      summary: { total_trees, total_cycles, largest_tree_root: bestRoot }
    });

  } catch (error) {
    res.status(500).json({ is_success: false, message: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
