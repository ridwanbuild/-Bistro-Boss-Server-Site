import express from "express";
import cors from "cors";
const app = express();
const port = process.env.PORT || 5000;
import "dotenv/config";
import jwt, { decode } from "jsonwebtoken";

import { MongoClient, ObjectId, ServerApiVersion } from "mongodb";

// Middle war
app.use(express.json());
app.use(cors());



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.37zek.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    const userCollection = client.db("Bistro-Boss").collection("users");
    const menuCollection = client.db("Bistro-Boss").collection("menu");
    const reviewCollection = client.db("Bistro-Boss").collection("reviews");
    const cartCollection = client.db("Bistro-Boss").collection("carts");




    // jwt collection data data from db ------------------------------ >

    // jwt relative api here
    app.post("/jwt", async (req, res) => {
      const user = req.body;
      const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "1hr",
      });

      res.send({ token });
    });


    // verify token here
    const verifyToken = (req, res, next) => {
      // console.log("inside verify token number ", req.headers);
      if (!req.headers.authorization) {
        return res.status(401).send({ message: "forbidden access " });
      }
      const token = req.headers.authorization.split(" ")[1];
      jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (error, decoded) => {
        if (error) {
          return res.status(401).send({ message: "Forbidden access " });
        }
        req.decoded = decoded;
        next();
      });
    };

    // verify admin the user
    const verifyAdmin =  async (req, res, next) =>{
      const email = req.decoded.email
      const query ={email: email}
      const user = await userCollection.findOne(query)
      const isAdmin = user?.role === 'admin'
      if(!isAdmin) {
        return res.status(401).send({message: "forbidding access "})
      }

      next()
    }




    // users collection data data from db ------------------------------ >
    // ## post
    app.post("/users", async (req, res) => {
      try {
        const users = req.body;
        // if already user exist so don't put again the users on the server
        const query = { email: users.email };
        const existUser = await userCollection.findOne(query);
        if (existUser) {
          return res.send({
            message: "The user already exist on the server",
            insertedId: null,
          });
        }

        const result = await userCollection.insertOne(users);
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed to add users collection" });
      }
    });

    // ## get user
    app.get("/users", verifyToken, verifyAdmin, async (req, res) => {
      try {
        // console.log(req.headers);
        const result = await userCollection.find().toArray();
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed to get user data" });
      }
    });

    // ## get email by users
    app.get('/users/admin/:email', verifyToken, async(req, res) =>{
      
        const email = req.params.email
        
        if(email !== req.decoded.email){
          return res.status(403).send({message: 'unauthrazation access'})
        }

        const query = {email: email}
        const user = await userCollection.findOne(query)
        let admin = false
        if(user) {
          admin = user?.role === 'admin'
        }

        res.send({admin})

    })


        // ## update with admin create by role base authentication
    app.patch("/users/admin/:id", verifyToken, async (req, res) => {
      try {
        const id = req.params.id;
        const filter = { _id: new ObjectId(id) };

        //update or admin crate
        const updateDoc = {
          $set: {
            role: "admin",
          },
        };

        const result = await userCollection.updateOne(filter, updateDoc);
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed user update or admin creator" });
      }
    });


    // ## delete user
    app.delete("/users/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await userCollection.deleteOne(query);
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed user delete" });
      }
    });



    






    // cart collection data from api  ------------------------------ >
    // ## post
    app.post("/carts", async (req, res) => {
      try {
        const cartItem = req.body;
        const result = await cartCollection.insertOne(cartItem);
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed to add item to cart" });
      }
    });


    // ## get : get all data and specific by email
    app.get("/carts", async (req, res) => {
      try {
        const email = req.query.email;
        const query = { email: email };
        const result = await cartCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed cart get all data" });
      }
    });

    app.delete("/carts/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await cartCollection.deleteOne(query);
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed cart get delete" });
      }
    });







    // menu collection data data from db ------------------------------

    app.post("/menu", verifyToken, verifyAdmin, async (req, res) => {
      try {
        const menuItem = req.body;
        const result = await menuCollection.insertOne(menuItem);
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed to add item to menu" });
      }
    });
    
    // ## get
    app.get("/menu", async (req, res) => {
      const result = await menuCollection.find().toArray();
      res.send(result);
    });


    app.delete("/menu/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await menuCollection.deleteOne(query);
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Failed menu" });
      }
    });





    // reviews review collection data data from db ------------------------------
    // ## get
    app.get("/reviews", async (req, res) => {
      const result = await reviewCollection.find().toArray();
      res.send(result);
    });






    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
  }
}
run().catch(console.dir);

// check on the server
app.get("/", (req, res) => {
  res.send("mearn stack final project Bistro Boss");
});

app.listen(port, () => {
  console.log("this is bistro boss here", port);
});
