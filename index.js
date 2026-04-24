const express = require("express");
const cors = require("cors");

class NetworkAssembler {
  constructor(payload) {
    this.rawLines = payload;
    this.unrecognizedEdges = [];
    this.repeatedLinks = [];
    this.forestStructures = [];
    
    this.linkTracker = new Set();
    this.firstParentMap = new Map();
    this.nodeConnections = new Map();
    this.globalIdentities = new Set();
  }

  process() {
    this.parseInput();
    this.assembleGroups();
    this.computeStatistics();
    return this.exportPayload();
  }

  parseInput() {
    const formatRegex = /^[A-Z]->[A-Z]$/;
    
    this.rawLines.forEach(item => {
      if (typeof item !== "string") {
        this.unrecognizedEdges.push(String(item));
        return;
      }
      
      const cleanText = item.trim();
      const isValid = formatRegex.test(cleanText) && cleanText[0] !== cleanText[3];
      
      if (!isValid) {
        this.unrecognizedEdges.push(cleanText);
        return;
      }
      
      if (this.linkTracker.has(cleanText)) {
        if (!this.repeatedLinks.includes(cleanText)) {
          this.repeatedLinks.push(cleanText);
        }
      } else {
        this.linkTracker.add(cleanText);
        
        const parentNode = cleanText[0];
        const childNode = cleanText[3];
        
        this.globalIdentities.add(parentNode);
        this.globalIdentities.add(childNode);
        
        if (!this.firstParentMap.has(childNode)) {
          this.firstParentMap.set(childNode, parentNode);
          
          if (!this.nodeConnections.has(parentNode)) {
            this.nodeConnections.set(parentNode, []);
          }
          this.nodeConnections.get(parentNode).push(childNode);
        }
      }
    });
  }

  assembleGroups() {
    const undirectedGraph = new Map();
    Array.from(this.globalIdentities).forEach(node => undirectedGraph.set(node, []));

    for (const [child, parent] of this.firstParentMap.entries()) {
      undirectedGraph.get(parent).push(child);
      undirectedGraph.get(child).push(parent);
    }

    const componentClusters = [];
    const parsedNodes = new Set();
    const sortedNodes = Array.from(this.globalIdentities).sort((a,b) => a.localeCompare(b));

    for (const nd of sortedNodes) {
      if (parsedNodes.has(nd)) continue;

      const cluster = [];
      const queue = [nd];
      parsedNodes.add(nd);

      while (queue.length > 0) {
        const current = queue.shift();
        cluster.push(current);

        const neighbors = undirectedGraph.get(current) || [];
        for (const neg of neighbors) {
          if (!parsedNodes.has(neg)) {
            parsedNodes.add(neg);
            queue.push(neg);
          }
        }
      }
      componentClusters.push(cluster);
    }

    for (const clusterNodes of componentClusters) {
      clusterNodes.sort((a,b) => a.localeCompare(b));
      
      const validRootsInCluster = clusterNodes.filter(n => !this.firstParentMap.has(n));
      const groupLeader = validRootsInCluster.length > 0 ? validRootsInCluster[0] : clusterNodes[0];

      const detectCycleIterative = (nodes) => {
        const globalVisited = new Set();
        
        for (const n of nodes) {
          if (globalVisited.has(n)) continue;
          
          const stack = [{ node: n, path: new Set([n]) }];
          
          while (stack.length > 0) {
            const { node, path } = stack.pop();
            globalVisited.add(node);
            
            const forwards = this.nodeConnections.get(node) || [];
            for (const nxt of forwards) {
              if (path.has(nxt)) return true;
              
              const newPath = new Set(path);
              newPath.add(nxt);
              stack.push({ node: nxt, path: newPath });
            }
          }
        }
        return false;
      };

      const scanStartNodes = validRootsInCluster.length > 0 ? [groupLeader] : clusterNodes;
      const hasCycle = detectCycleIterative(scanStartNodes);

      if (hasCycle) {
        this.forestStructures.push({
          root: groupLeader,
          tree: {},
          has_cycle: true
        });
      } else {
        const buildNested = (curr) => {
          const children = this.nodeConnections.get(curr) || [];
          const obj = {};
          children.forEach(c => {
            obj[c] = buildNested(c);
          });
          return obj;
        };

        const calcDeepestLevel = (curr) => {
          const children = this.nodeConnections.get(curr) || [];
          if (children.length === 0) return 1;
          return 1 + Math.max(...children.map(calcDeepestLevel));
        };

        this.forestStructures.push({
          root: groupLeader,
          tree: { [groupLeader]: buildNested(groupLeader) },
          depth: calcDeepestLevel(groupLeader)
        });
      }
    }

    this.forestStructures.sort((x, y) => {
      const cycleDiff = (x.has_cycle ? 1 : 0) - (y.has_cycle ? 1 : 0);
      if (cycleDiff !== 0) return cycleDiff;
      return x.root.localeCompare(y.root);
    });
  }

  computeStatistics() {
    const perfectTrees = this.forestStructures.filter(t => !t.has_cycle);
    const brokenCycles = this.forestStructures.filter(t => t.has_cycle);

    let maxDepthRoot = "";
    let highestDepth = -1;

    perfectTrees.forEach(t => {
      if (t.depth > highestDepth || (t.depth === highestDepth && t.root.localeCompare(maxDepthRoot) < 0)) {
        highestDepth = t.depth;
        maxDepthRoot = t.root;
      }
    });

    this.finalSummary = {
      total_trees: perfectTrees.length,
      total_cycles: brokenCycles.length,
      largest_tree_root: maxDepthRoot
    };
  }

  exportPayload() {
    return {
      user_id: "rishabsripathy_18032006",
      email_id: "rs7756@srmist.edu.in",
      college_roll_number: "RA231103012201",
      hierarchies: this.forestStructures,
      invalid_entries: this.unrecognizedEdges,
      duplicate_edges: this.repeatedLinks,
      summary: this.finalSummary
    };
  }
}

const WebService = express();
WebService.use(cors());
WebService.use(express.json());

WebService.post("/bfhl", (request, response) => {
  const payload = request.body.data;
  if (!Array.isArray(payload)) {
    return response.status(400).json({ error: "Input must be an array of structural strings." });
  }
  
  const analyzerEngine = new NetworkAssembler(payload);
  const resultObj = analyzerEngine.process();
  response.status(200).json(resultObj);
});

WebService.get("/", (req, res) => res.json({ system_status: "Operational Backend" }));

const SERVICE_PORT = process.env.PORT || 3000;
WebService.listen(SERVICE_PORT, () => console.log(`Service binding initialized over port ${SERVICE_PORT}`));
