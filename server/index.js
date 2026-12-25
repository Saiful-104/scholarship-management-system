require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const {
  createApplicationCheckoutSession,
  createOrReuseApplicationCheckoutSession,
  getApplicationFeeCents,
  recordPaidCheckoutSession,
} = require("./payment");
const {
  deleteOwnedReview,
  deleteReviewById,
  findPublicScholarshipReviews,
  getReviewIdentity,
  insertReviewOnce,
  updateOwnedReview,
  updateScholarshipReviewStats,
} = require("./review");
const {
  createScholarshipSort,
  deleteScholarshipIfUnreferenced,
  escapeRegex,
  findScholarshipById,
  normalizeScholarshipAmounts,
  parseScholarshipListQuery,
} = require("./scholarship");
const {
  deletePendingUnpaidApplication,
  findCompletedPaidApplication,
  insertApplicationOnce,
  rejectApplication,
  updateApplicationFeedback,
  updatePaidApplicationStatus,
  updatePendingApplication,
  validateApplicationUpdates,
} = require("./application");
const { deleteUser, updateUserRole } = require("./admin-user");
const {
  createRoleVerifier,
  findAuthenticatedUserRole,
} = require("./authorization");
const { addWishlistItemOnce } = require("./wishlist");
const { createStripeWebhookHandler } = require("./stripe-webhook");
const port = process.env.PORT || 3000;
const decoded = Buffer.from(process.env.FB_SERVICE_KEY, "base64").toString(
  "utf-8",
);
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const serviceAccount = JSON.parse(decoded);
const firebaseApp = initializeApp({
  credential: cert(serviceAccount),
});

const app = express();
// middleware
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = new Set([
        process.env.CLIENT_DOMAIN,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
      ]);
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    optionsSuccessStatus: 200,
  }),
);
let processStripeWebhookEvent;
app.post(
  "/stripe-webhook",
  express.raw({ type: "application/json" }),
  createStripeWebhookHandler({
    stripe,
    getWebhookSecret: () => process.env.STRIPE_WEBHOOK_SECRET,
    isReady: () => Boolean(processStripeWebhookEvent),
    handlePaidSession: session => processStripeWebhookEvent(session),
  }),
);
app.use(express.json());



// jwt middlewares
const verifyJWT = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).send({ message: "Unauthorized Access!" });
  }
  try {
    const decoded = await getAuth(firebaseApp).verifyIdToken(token);
    if (!decoded.email) {
      return res.status(401).send({ message: "Unauthorized Access!" });
    }
    req.tokenEmail = decoded.email;
    req.tokenUid = decoded.uid;
    req.tokenName = decoded.name;
    next();
  } catch (err) {
    console.error("Firebase token verification failed:", err.message);
    return res.status(401).send({ message: "Unauthorized Access!" });
  }
};

const client = new MongoClient(process.env.MONGODB_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});
async function run() {
  try {
     await client.connect();
    console.log("✅ MongoDB connected successfully");
    const db = client.db("scholarshipDB");
    const scholarshipsCollection = db.collection("scholarships");
    const reviewsCollection = db.collection("reviews");
    const usersCollection = db.collection("users");
    const applicationsCollection = db.collection("applications");
    const paymentsCollection = db.collection("payments");
    const wishlistCollection = db.collection("wishlist");
    await applicationsCollection.createIndex(
      { scholarshipId: 1, userEmail: 1 },
      { unique: true, name: "unique_application_per_student_scholarship" },
    );
    await reviewsCollection.createIndex(
      { scholarshipId: 1, userEmail: 1 },
      { unique: true, name: "unique_review_per_student_scholarship" },
    );
    await wishlistCollection.createIndex(
      { userEmail: 1, scholarshipId: 1 },
      { unique: true, name: "unique_wishlist_item_per_student_scholarship" },
    );
    await paymentsCollection.createIndex(
      { stripeSessionId: 1 },
      { unique: true, name: "unique_payment_per_stripe_session" },
    );

    processStripeWebhookEvent = session =>
      recordPaidCheckoutSession({
        session,
        scholarshipsCollection,
        applicationsCollection,
        paymentsCollection,
      });

    const verifyAdmin = createRoleVerifier("admin", usersCollection);
    const verifyModerator = createRoleVerifier("moderator", usersCollection);
    const verifyProvider = createRoleVerifier("provider", usersCollection);
    const verifyStudent = createRoleVerifier(
      "student",
      usersCollection,
      "Only students can make payments",
    );

    app.get(
      "/provider/scholarships",
      verifyJWT,
      verifyProvider,
      async (req, res) => {
        try {
          const data = await scholarshipsCollection
            .find({
              $or: [
                { providerUid: req.tokenUid },
                { postedUserEmail: req.tokenEmail, providerUid: { $exists: false } },
              ],
            })
            .sort({ scholarshipPostDate: -1 })
            .toArray();
          return res.send({ success: true, data });
        } catch (error) {
          console.error("Provider scholarship list failed:", error);
          return res.status(500).send({
            success: false,
            message: "Unable to load your scholarships",
          });
        }
      },
    );

    app.post(
      "/provider/scholarships",
      verifyJWT,
      verifyProvider,
      async (req, res) => {
        try {
          const validation = normalizeScholarshipAmounts(req.body, {
            requireApplicationFees: true,
          });
          if (validation.error) {
            return res.status(400).send({
              success: false,
              message: validation.error,
            });
          }
          const scholarshipData = {
            ...validation.data,
            postedUserEmail: req.tokenEmail,
            providerUid: req.tokenUid,
            scholarshipPostDate:
              validation.data.scholarshipPostDate || new Date().toISOString(),
            applicationData: new Date(),
          };
          const result = await scholarshipsCollection.insertOne(scholarshipData);
          return res.status(201).send({
            success: true,
            data: { insertedId: result.insertedId },
          });
        } catch (error) {
          console.error("Provider scholarship create failed:", error);
          return res.status(500).send({
            success: false,
            message: "Unable to create scholarship",
          });
        }
      },
    );

    app.delete(
      "/provider/scholarships/:id",
      verifyJWT,
      verifyProvider,
      async (req, res) => {
        try {
          if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).send({
              success: false,
              message: "Invalid scholarship ID",
            });
          }
          const scholarship = await scholarshipsCollection.findOne({
            _id: new ObjectId(req.params.id),
            providerUid: req.tokenUid,
          });
          if (!scholarship) {
            return res.status(404).send({
              success: false,
              message: "Scholarship not found",
            });
          }
          const outcome = await deleteScholarshipIfUnreferenced({
            id: req.params.id,
            scholarshipsCollection,
            applicationsCollection,
            reviewsCollection,
            wishlistCollection,
          });
          if (outcome.statusCode) {
            return res.status(outcome.statusCode).send({
              success: false,
              message: outcome.message,
            });
          }
          return res.send({ success: true, data: outcome.result });
        } catch (error) {
          console.error("Provider scholarship deletion failed:", error);
          return res.status(500).send({
            success: false,
            message: "Unable to delete scholarship",
          });
        }
      },
    );

    //add new scholarship

    app.post("/scholarships",verifyJWT,verifyAdmin, async (req, res) => {
      try {
        const validation = normalizeScholarshipAmounts(req.body, {
          requireApplicationFees: true,
        });
        if (validation.error) {
          return res.status(400).send({
            success: false,
            message: validation.error,
          });
        }
        const scholarshipData = validation.data;

        if (!scholarshipData.scholarshipPostDate) {
          scholarshipData.scholarshipPostDate = new Date().toISOString();
        }
        scholarshipData.applicationData = new Date();
        const result = await scholarshipsCollection.insertOne(scholarshipData);
        //console.log(result)
        res.send({
          success: true,
          data: result,
        });
      } catch (err) {
        console.error("Add Scholarship Error:", err);
        res.status(500).send({
          success: false,
          message: "Error adding scholarship",
        });
      }
    });

    //get all scholarships for admin

    app.get("/admin/scholarships", verifyJWT, verifyAdmin, async (req, res) => {
      try {
        const scholarship = await scholarshipsCollection.find().toArray();
        res.send({
          success: true,
          data: scholarship,
        });
      } catch (err) {
        console.log(err);
        res.status(500).send({
          success: false,
          message: "find error fetching scholarships",
        });
      }
    });

    //delete shcolarship by id

    app.delete("/scholarships/:id", verifyJWT, verifyAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid scholarship ID",
          });
        }
        const deletion = await deleteScholarshipIfUnreferenced({
          id,
          scholarshipsCollection,
          applicationsCollection,
          reviewsCollection,
          wishlistCollection,
        });
        if (deletion.statusCode) {
          return res.status(deletion.statusCode).send({
            success: false,
            message: deletion.message,
          });
        }
        res.send({
          success: true,
          data: deletion.result,
        });
      } catch (err) {
        console.error("Delete Scholarship Error:", err);
        res.status(500).send({
          success: false,
          message: "Error deleting scholarship",
        });
      }
    });

    //update one
    app.put("/scholarships/:id", verifyJWT, verifyAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid scholarship ID",
          });
        }
        const validation = normalizeScholarshipAmounts(req.body);
        if (validation.error) {
          return res.status(400).send({
            success: false,
            message: validation.error,
          });
        }
        const updateData = validation.data;
        const result = await scholarshipsCollection.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: updateData,
          },
        );
        res.send({
          success: true,
          data: result,
        });
      } catch (err) {
        console.error("Update Scholarship Error:", err);
        res.status(500).send({
          success: false,
          message: "Error updating scholarship",
        });
      }
    });

    // scholarship for search
    app.get("/scholarships", async (req, res) => {
      try {
        const parsedQuery = parseScholarshipListQuery(req.query);
        if (parsedQuery.error) {
          return res.status(400).send({
            success: false,
            message: parsedQuery.error,
          });
        }
        const { search, category, subject, country, degree, page, limit, sort, order } =
          parsedQuery.data;

        // console.log("Query received:", {
        //   search,
        //   category,
        //   subject,
        //   country,
        //   degree,
        // });

        let query = {};

        if (search && search.trim() !== "") {
          const literalSearch = escapeRegex(search);
          query.$or = [
            { scholarshipName: { $regex: literalSearch, $options: "i" } },
            { universityName: { $regex: literalSearch, $options: "i" } },
            { degree: { $regex: literalSearch, $options: "i" } },
          ];
        }

        if (category && category !== "all") {
          query.scholarshipCategory = category;
        }

        if (subject && subject !== "all") {
          query.subjectCategory = subject;
        }
        if (country && country !== "all") {
          query.universityCountry = country;
        }

        if (degree && degree !== "all") {
          query.degree = degree;
        }
           const currentPage = page;
           const pageSize = limit;
    const skip = (currentPage - 1) * pageSize;

  const total = await scholarshipsCollection.countDocuments(query);

        const scholarships = await scholarshipsCollection
          .find(query, { projection: { postedUserEmail: 0 } })
          .sort(createScholarshipSort({ sort, order }))
          .skip(skip)
          .limit(pageSize)
          .toArray();

        res.send({
          success: true,
          data: scholarships,
           pagination: {      
        currentPage,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
        });
      } catch (err) {
        console.error(err);
        res.status(500).send({
          success: false,
          message: "Error fetching scholarships",
        });
      }
    });

    // scholarship for filter
    // app.get("/api/scholarships/filters", async (req, res) => {
    //   try {
    //     const categories = await scholarshipsCollection.distinct(
    //       "scholarshipCategory",
    //     );
    //     const subjects =
    //       await scholarshipsCollection.distinct("subjectCategory");
    //     const countries =
    //       await scholarshipsCollection.distinct("universityCountry");
    //     const degrees = await scholarshipsCollection.distinct("degree");

    //     const filters = {
    //       categories: categories.filter((c) => c && c.trim() !== "").sort(),
    //       subjects: subjects.filter((s) => s && s.trim() !== "").sort(),
    //       countries: countries.filter((c) => c && c.trim() !== "").sort(),
    //       degrees: degrees.filter((d) => d && d.trim() !== "").sort(),
    //     };

    //     res.send({
    //       success: true,
    //       data: filters,
    //     });
    //   } catch (err) {
    //     console.error(err);
    //     res.status(500).send({
    //       success: false,
    //       message: "Error fetching filter options",
    //     });
    //   }
    // });

    // Top Scholarships
  app.get("/api/scholarships/filters", async (req, res) => {
  try {
    const result = await scholarshipsCollection.aggregate([
      {
        $facet: {
          categories: [
            { $match: { scholarshipCategory: { $exists: true, $ne: "" } } },
            { $group: { _id: "$scholarshipCategory" } },
            { $sort: { _id: 1 } }
          ],
          subjects: [
            { $match: { subjectCategory: { $exists: true, $ne: "" } } },
            { $group: { _id: "$subjectCategory" } },
            { $sort: { _id: 1 } }
          ],
          countries: [
            { $match: { universityCountry: { $exists: true, $ne: "" } } },
            { $group: { _id: "$universityCountry" } },
            { $sort: { _id: 1 } }
          ],
          degrees: [
            { $match: { degree: { $exists: true, $ne: "" } } },
            { $group: { _id: "$degree" } },
            { $sort: { _id: 1 } }
          ]
        }
      }
    ]).toArray();

    const filters = {
      categories: result[0]?.categories.map(c => c._id) || [],
      subjects: result[0]?.subjects.map(s => s._id) || [],
      countries: result[0]?.countries.map(c => c._id) || [],
      degrees: result[0]?.degrees.map(d => d._id) || [],
    };

    res.send({
      success: true,
      data: filters,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      success: false,
      message: "Error fetching filter options",
    });
  }
});
  
    app.get("/top/scholarships", async (req, res) => {
      try {
        const topScholarships = await scholarshipsCollection
          .find({}, { projection: { postedUserEmail: 0 } })
          .sort({ applicationFees: 1, scholarshipPostDate: -1 })
          .limit(6)
          .toArray();

        res.send({
          success: true,
          data: topScholarships,
        });
      } catch (err) {
        console.error(err);
        res.status(500).send({
          success: false,
          message: "Error fetching top scholarships",
        });
      }
    });

// get single scholarship
    app.get("/scholarships/:id", async (req, res) => {
  try {
    const result = await findScholarshipById(
      req.params.id,
      scholarshipsCollection,
      { projection: { postedUserEmail: 0 } },
    );
    if (result.statusCode) {
      return res.status(result.statusCode).send({
        success: false,
        message: result.message,
      });
    }
    return res.send({ success: true, data: result.scholarship });
  } catch (error) {
    console.error("Get scholarship error:", error);
    return res.status(500).send({
      success: false,
      message: "Error fetching scholarship",
    });
  }
});

    // Get scholarship recommendations by category
app.get("/recommendations/:category", async (req, res) => {
  try {
    const { category } = req.params;
    const { exclude } = req.query;
    
    if (!category || category === "undefined") {
      return res.status(400).send({
        success: false,
        message: "Category is required"
      });
    }
    
    let query = {
      scholarshipCategory: category
    };
    
    // Exclude current scholarship
    if (exclude && ObjectId.isValid(exclude)) {
      query._id = { $ne: new ObjectId(exclude) };
    }
    
    const recommendations = await scholarshipsCollection
      .find(query, { projection: { postedUserEmail: 0 } })
      .sort({ applicationFees: 1, scholarshipPostDate: -1 })
      .limit(6)
      .toArray();
    
    res.send({
      success: true,
      data: recommendations
    });
  } catch (error) {
    console.error("Get recommendations error:", error);
    res.status(500).send({
      success: false,
      message: error.message
    });
  }
});
    // Get recommendations by scholarship ID
app.get("/recommendations/by-scholarship/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid scholarship ID",
      });
    }
    
    // Get current scholarship
    const currentScholarship = await scholarshipsCollection.findOne({
      _id: new ObjectId(id)
    });
    
    if (!currentScholarship) {
      return res.status(404).send({
        success: false,
        message: "Scholarship not found"
      });
    }
    
    const { scholarshipCategory } = currentScholarship;
    
    if (!scholarshipCategory) {
      // If no category, return some random scholarships
      const randomRecommendations = await scholarshipsCollection
        .aggregate([
          { $match: { _id: { $ne: new ObjectId(id) } } },
          { $sample: { size: 3 } },
          { $project: { postedUserEmail: 0 } },
        ])
        .toArray();
      
      return res.send({
        success: true,
        data: randomRecommendations
      });
    }
    
    // Get recommendations by same category
    const recommendations = await scholarshipsCollection
      .find({
        _id: { $ne: new ObjectId(id) },
        scholarshipCategory: scholarshipCategory
      }, {
        projection: { postedUserEmail: 0 },
      })
      .sort({ 
        applicationFees: 1,
        scholarshipPostDate: -1 
      })
      .limit(3)
      .toArray();
    
    // If not enough recommendations, supplement with other scholarships
    if (recommendations.length < 3) {
      const additionalRecommendations = await scholarshipsCollection
        .find({
          _id: { 
            $ne: new ObjectId(id),
            $nin: recommendations.map(r => r._id)
          }
        }, {
          projection: { postedUserEmail: 0 },
        })
        .sort({ applicationFees: 1 })
        .limit(3 - recommendations.length)
        .toArray();
      
      recommendations.push(...additionalRecommendations);
    }
    
    res.send({
      success: true,
      data: recommendations
    });
  } catch (error) {
    console.error("Get recommendations by ID error:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching recommendations"
    });
  }
});

//add to wishlist

app.post('/wishlist', verifyJWT, verifyStudent, async (req,res)=>{
    try{
      const { scholarshipId } = req.body;
      const userEmail = req.tokenEmail;
        if (!ObjectId.isValid(scholarshipId)) {
      return res.status(400).send({
        success: false,
        message: "A valid scholarshipId is required"
      });
    }
     const existing =await wishlistCollection.findOne({
      userEmail,
      scholarshipId: new ObjectId(scholarshipId)
     });
     if(existing){
      return res.status(400).send({
        success: false,
        message: "Already in wishlist"
      });
     }
      const scholarship = await scholarshipsCollection.findOne({
      _id: new ObjectId(scholarshipId)
    });
    
    if (!scholarship) {
      return res.status(404).send({
        success: false,
        message: "Scholarship not found"
      });
    }
     const wishlistItem ={
      userEmail,
      scholarshipId:new ObjectId(scholarshipId),
          createdAt: new Date(),
      updatedAt: new Date(),
      scholarshipDetails: scholarship
     }
     const addedItem = await addWishlistItemOnce({
       item: wishlistItem,
       wishlistCollection,
     });
     if (!addedItem.created) {
       return res.status(409).send({
         success: false,
         message: "Already in wishlist",
       });
     }
     return res.status(201).send({
       success: true,
       message: "Added to wishlist",
       data: addedItem.result,
     });

    }
    catch(err){
      console.error("Add wishlist error:", err);
res.status(500).send({
      success: false,
      message: "Error adding to wishlist"
    });
    }
})

app.get("/wishlist/:email", verifyJWT, verifyStudent, async (req, res) => {
  try {
    const { email } = req.params;
    
    if (req.tokenEmail !== email) {
      return res.status(403).send({
        success: false,
        message: "Unauthorized access"
      });
    }
    
    const wishlistItems = await wishlistCollection
      .find(
        { userEmail: email },
        { projection: { "scholarshipDetails.postedUserEmail": 0 } },
      )
      .sort({ createdAt: -1 })
      .toArray();
    
    // Extract scholarship details
    const scholarships = wishlistItems.map(item => item.scholarshipDetails);
    
    res.send({
      success: true,
      data: scholarships
    });
  } catch (error) {
    console.error("Get wishlist error:", error);
    res.status(500).send({
      success: false,
      message: "Error fetching wishlist"
    });
  }
});
// Remove from wishlist
app.delete("/wishlist/:email/:scholarshipId", verifyJWT, verifyStudent, async (req, res) => {
  try {
    const { email, scholarshipId } = req.params;
    
    if (req.tokenEmail !== email) {
      return res.status(403).send({
        success: false,
        message: "Unauthorized access"
      });
    }
    if (!ObjectId.isValid(scholarshipId)) {
      return res.status(400).send({
        success: false,
        message: "Invalid scholarship ID",
      });
    }
    
    const result = await wishlistCollection.deleteOne({
      userEmail: email,
      scholarshipId: new ObjectId(scholarshipId)
    });
    
    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: "Item not found in wishlist"
      });
    }
    
    res.send({
      success: true,
      message: "Removed from wishlist",
      data: result
    });
  } catch (error) {
    console.error("Remove from wishlist error:", error);
    res.status(500).send({
      success: false,
      message: error.message
    });
  }
});


    app.post(
      "/save-application",
      verifyJWT,
      verifyStudent,
      async (req, res) => {
        try {
          const { scholarshipId } = req.body;
          if (!ObjectId.isValid(scholarshipId)) {
            return res.status(400).send({
              success: false,
              message: "A valid scholarshipId is required",
            });
          }

          const scholarship = await scholarshipsCollection.findOne({
            _id: new ObjectId(scholarshipId),
          });
          if (!scholarship) {
            return res.status(404).send({
              success: false,
              message: "Scholarship not found",
            });
          }

          const applicationFees = Number(scholarship.applicationFees ?? 0);
          if (!Number.isFinite(applicationFees) || applicationFees < 0) {
            return res.status(400).send({
              success: false,
              message: "Scholarship application fee is invalid",
            });
          }

          const applicationQuery = {
            scholarshipId: scholarship._id,
            userEmail: req.tokenEmail,
          };
          const existingApp = await applicationsCollection.findOne(applicationQuery);
          if (existingApp) {
            if (existingApp.paymentStatus === "paid") {
              return res.status(409).send({
                success: false,
                message: "You have already applied for this scholarship",
              });
            }
            return res.send({
              success: true,
              message: "Unpaid application already exists",
              data: existingApp,
            });
          }

          const application = {
            scholarshipId: scholarship._id,
            userId: req.tokenUid,
            userName: req.tokenName || req.tokenEmail,
            userEmail: req.tokenEmail,
            universityName: scholarship.universityName,
            universityAddress: `${scholarship.universityCity || ""}, ${
              scholarship.universityCountry || ""
            }`.trim(),
            subjectCategory: scholarship.subjectCategory,
            scholarshipCategory: scholarship.scholarshipCategory || "Unknown",
            degree: scholarship.degree,
            applicationFees,
            serviceCharge: Number(scholarship.serviceCharge || 0),
            applicationStatus: "pending",
            paymentStatus: "unpaid",
            applicationDate: new Date(),
            feedback: "",
            contactNumber: "",
            address: "",
            additionalInfo: "",
            updatedAt: null,
          };
          const savedApplication = await insertApplicationOnce({
            application,
            applicationsCollection,
          });
          if (!savedApplication.created && savedApplication.application.paymentStatus === "paid") {
            return res.status(409).send({
              success: false,
              message: "You have already applied for this scholarship",
            });
          }
          return res.status(savedApplication.created ? 201 : 200).send({
            success: true,
            ...(savedApplication.created
              ? {}
              : {
                  message: "Unpaid application already exists",
                }),
            data: savedApplication.application,
          });
        } catch (err) {
          console.error("Save Application error", err);
          return res
            .status(500)
            .send({ success: false, message: "Error saving application" });
        }
      },
    );

    app.post(
      "/create-checkout-session",
      verifyJWT,
      verifyStudent,
      async (req, res) => {
        try {
          const { scholarshipId } = req.body;
          if (!ObjectId.isValid(scholarshipId)) {
            return res.status(400).send({
              success: false,
              message: "A valid scholarshipId is required",
            });
          }

          const scholarship = await scholarshipsCollection.findOne({
            _id: new ObjectId(scholarshipId),
          });
          if (!scholarship) {
            return res.status(404).send({
              success: false,
              message: "Scholarship not found",
            });
          }

          const application = await applicationsCollection.findOne({
            scholarshipId: scholarship._id,
            userEmail: req.tokenEmail,
          });
          if (!application || application.paymentStatus === "paid") {
            return res.status(application ? 409 : 404).send({
              success: false,
              message: application
                ? "This application has already been paid"
                : "Submit the application before starting checkout",
            });
          }
          if (application.applicationStatus !== "pending") {
            return res.status(409).send({
              success: false,
              message: "This application is no longer payable",
            });
          }
          const amountCents = getApplicationFeeCents(application.applicationFees);
          if (amountCents === null || amountCents <= 0) {
            return res.status(400).send({
              success: false,
              message: "A positive application fee is required for checkout",
            });
          }

          const checkout = await createOrReuseApplicationCheckoutSession({
            stripe,
            application,
            scholarship,
            userEmail: req.tokenEmail,
            userId: req.tokenUid,
            clientDomain: process.env.CLIENT_DOMAIN,
            applicationsCollection,
            scholarshipsCollection,
          });

          if (checkout.paid) {
            return res.status(409).send({
              success: false,
              message: "Payment is already complete; refresh your applications",
            });
          }
          return res.send({ url: checkout.session.url });
        } catch (err) {
          console.error("Stripe Checkout Error:", err);
          return res.status(500).send({
            success: false,
            message: "Failed to create checkout session",
          });
        }
      },
    );

    app.post(
      "/update-free-application",
      verifyJWT,
      verifyStudent,
      async (req, res) => {
        try {
          const { scholarshipId } = req.body;
          if (!ObjectId.isValid(scholarshipId)) {
            return res.status(400).send({
              success: false,
              message: "A valid scholarshipId is required",
            });
          }

          const scholarship = await scholarshipsCollection.findOne({
            _id: new ObjectId(scholarshipId),
          });
          if (!scholarship) {
            return res.status(404).send({
              success: false,
              message: "Scholarship not found",
            });
          }
          const applicationQuery = {
            scholarshipId: scholarship._id,
            userEmail: req.tokenEmail,
          };
          const existingApp = await applicationsCollection.findOne(applicationQuery);
          if (!existingApp) {
            return res.status(404).send({
              success: false,
              message: "Submit the application before completing it",
            });
          }
          if (existingApp.paymentStatus === "paid") {
            return res.send({
              success: true,
              message: "Free application was already submitted",
            });
          }
          if (getApplicationFeeCents(existingApp.applicationFees) !== 0) {
            return res.status(400).send({
              success: false,
              message: "This application requires payment",
            });
          }
          if (existingApp.applicationStatus !== "pending") {
            return res.status(409).send({
              success: false,
              message: "This application is no longer payable",
            });
          }

          const result = await applicationsCollection.updateOne(
            {
              ...applicationQuery,
              paymentStatus: { $ne: "paid" },
              applicationStatus: "pending",
            },
            {
              $set: {
                paymentStatus: "paid",
                applicationFees: 0,
                applicationDate: new Date(),
              },
            },
          );
          if (result.matchedCount !== 1) {
            return res.status(409).send({
              success: false,
              message: "Application status changed; refresh and try again",
            });
          }

          return res.send({ success: true, data: result });
        } catch (err) {
          console.error("Update Free Application Error:", err);
          return res
            .status(500)
            .send({ success: false, message: "Error updating application" });
        }
      },
    );

    app.post("/payment-success", verifyJWT, verifyStudent, async (req, res) => {
      try {
        const { sessionId } = req.body;
        if (typeof sessionId !== "string" || !sessionId) {
          return res.status(400).send({
            success: false,
            message: "A valid Stripe sessionId is required",
          });
        }

        const session = await stripe.checkout.sessions.retrieve(sessionId);
        const payment = await recordPaidCheckoutSession({
          session,
          scholarshipsCollection,
          applicationsCollection,
          paymentsCollection,
          expectedUserEmail: req.tokenEmail,
        });

        return res.send({
          success: true,
          message: "Payment successful and application saved!",
          scholarshipId: payment.scholarshipId,
          paidAmount: payment.paidAmount,
        });
      } catch (err) {
        console.error("Payment Success Error:", err);
        return res.status(err.statusCode || 500).send({
          success: false,
          message:
            err.statusCode && err.statusCode < 500
              ? err.message
              : "Error verifying payment",
        });
      }
    });

    //save or uodate a user data
    app.post("/users", verifyJWT, async (req, res) => {
      try {
        const query = {
          email: req.tokenEmail,
        };
        const alreadyExists = await usersCollection.findOne(query);
        if (alreadyExists) {
          const result = await usersCollection.updateOne(query, {
            $set: {
              last_loggedIn: new Date().toISOString(),
            },
          });
          return res.send(result);
        }
        const result = await usersCollection.insertOne({
          name: req.tokenName || req.body.name || req.tokenEmail,
          email: req.tokenEmail,
          image: req.body.image || "",
          createdAt: new Date().toISOString(),
          last_loggedIn: new Date().toISOString(),
          role: "student",
        });
        res.send(result);
      } catch (err) {
        console.error("USER SAVE/UPDATE ERROR 👉", err);
        res.status(500).send({
          success: false,
          message: "Error saving user",
        });
      }
    });

        //get a user role
      app.get("/user/role", verifyJWT, async (req, res) => {
        try {
          const role = await findAuthenticatedUserRole(
            req.tokenEmail,
            usersCollection,
          );
          return res.send({ role });
        } catch (err) {
          console.error("Get authenticated user role error:", err);
          return res.status(500).send({
            success: false,
            message: "Error fetching user role",
          });
        }
      });

    // get user role by emaill

    app.get("/user-role/:email", verifyJWT, async (req, res) => {
      try {
        if (req.tokenEmail !== req.params.email) {
          return res.status(403).send({ message: "Forbidden Access" });
        }
        const user = await usersCollection.findOne({
          email: req.tokenEmail,
        });
        if (user) {
          res.send({
            role: user.role || "student",
          });
        } else {
          res.send({ role: "student" });
        }
      } catch (err) {
        console.log(err);
        res.status(500).send({
          success: false,
          message: "Error fetching user role",
        });
      }
    });

    //get all users  for admin

    app.get("/admin/users", verifyJWT,verifyAdmin, async (req, res) => {
      try {
        const adminEmil = req.tokenEmail;
        const users = await usersCollection
          .find({
            email: { $ne: adminEmil },
          })
          .toArray();

        res.send({
          success: true,
          data: users,
        });
      } catch (err) {
        console.error(err);
        res.status(500).send({
          success: false,
          message: "Error fetching users",
        });
      }
    });
    //update user role

    app.patch("/users/:id/role",verifyJWT,verifyAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        const { role } = req.body;
        const outcome = await updateUserRole({
          id,
          role,
          actorEmail: req.tokenEmail,
          usersCollection,
        });
        if (outcome.statusCode) {
          return res.status(outcome.statusCode).send({
            success: false,
            message: outcome.message,
          });
        }
        return res.send({
          success: true,
          data: outcome.result,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error updating user role",
        });
      }
    });

    // Delete user

    app.delete("/users/:id",verifyJWT,verifyAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        const outcome = await deleteUser({
          id,
          actorEmail: req.tokenEmail,
          usersCollection,
          applicationsCollection,
          reviewsCollection,
          wishlistCollection,
          scholarshipsCollection,
        });
        if (outcome.statusCode) {
          return res.status(outcome.statusCode).send({
            success: false,
            message: outcome.message,
          });
        }
        return res.send({
          success: true,
          data: outcome.result,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error deleting user",
        });
      }
    });

    // get analytics data

    app.get("/analytics", verifyJWT,verifyAdmin,async (req, res) => {
      try {
        const totalUsers = await usersCollection.countDocuments();

        const totalScholarShips = await scholarshipsCollection.countDocuments();
        const paidApplications = await applicationsCollection
          .find({
            paymentStatus: "paid",
          })
          .toArray();

        const totalFees = paidApplications.reduce((sum, app) => {
          return sum + (app.applicationFees || 0);
        }, 0);
        // Applications per university
        const appsPerUniversity = await applicationsCollection
          .aggregate([
            { $group: { _id: "$universityName", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ])
          .toArray();

        // Applications per scholarship category
        const appsPerCategory = await applicationsCollection
          .aggregate([
            { $group: { _id: "$scholarshipCategory", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ])
          .toArray();
        //console.log("toooooooo",totalScholarShips)

        res.send({
          success: true,
          data: {
            totalUsers,
            totalScholarShips,
            totalFees,
            appsPerUniversity,
            appsPerCategory,
          },
        });
      } catch (err) {
        console.error(err);
        res.status(500).send({
          success: false,
          message: "Error fetching analytics",
        });
      }
    });

    // get my application

    app.get("/my-applications/:email", verifyJWT, async (req, res) => {
      try {
        const { email } = req.params;
        if (req.tokenEmail !== email) {
          return res
            .status(403)
            .send({ success: false, message: "Unauthorized" });
        }
        const result = await applicationsCollection
          .find({
            userEmail: email,
          })
          .toArray();

        res.send({
          success: true,
          data: result,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error fetching applications",
        });
      }
    });

    //application details
    app.get("/application-details/:id", verifyJWT, verifyStudent, async (req, res) => {
      try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) {
          return res
            .status(400)
            .send({ success: false, message: "Invalid application ID" });
        }

        const result = await applicationsCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!result) {
          return res
            .status(404)
            .send({ success: false, message: "Application not found" });
        }
        if (result.userEmail !== req.tokenEmail) {
          return res
            .status(403)
            .send({ success: false, message: "Unauthorized" });
        }
        res.send({
          success: true,
          data: {
            result,
          },
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error fetching application details",
        });
      }
    });

    //application delete
    app.delete("/applications/:id", verifyJWT, verifyStudent, async (req, res) => {
      try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) {
          return res
            .status(400)
            .send({ success: false, message: "Invalid application ID" });
        }
        const result = await applicationsCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!result) {
          return res
            .status(404)
            .send({ success: false, message: "Application not found" });
        }
        if (result.userEmail !== req.tokenEmail) {
          return res
            .status(403)
            .send({ success: false, message: "Unauthorized" });
        }
        if (result.applicationStatus !== "pending") {
          return res.status(400).send({
            success: false,
            message: "Cannot delete completed application",
          });
        }
        if (result.paymentStatus === "paid") {
          return res.status(400).send({
            success: false,
            message: "Cannot delete a paid application",
          });
        }
        const deletion = await deletePendingUnpaidApplication({
          id,
          userEmail: req.tokenEmail,
          applicationsCollection,
        });
        if (deletion.statusCode) {
          return res.status(deletion.statusCode).send({
            success: false,
            message: deletion.message,
          });
        }

        return res.send({
          success: true,
          data: deletion.result,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error deleting application",
        });
      }
    });
    // update application for edit
    app.put("/applications/:id", verifyJWT, verifyStudent, async (req, res) => {
      try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) {
          return res
            .status(400)
            .send({ success: false, message: "Invalid application ID" });
        }
        const validation = validateApplicationUpdates(req.body);
        if (validation.error) {
          return res.status(400).send({
            success: false,
            message: validation.error,
          });
        }
        const application = await applicationsCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!application) {
          return res
            .status(404)
            .send({ success: false, message: "Application not found" });
        }

        if (application.userEmail !== req.tokenEmail) {
          return res
            .status(403)
            .send({ success: false, message: "Unauthorized" });
        }
        if (application.applicationStatus !== "pending") {
          return res.status(400).send({
            success: false,
            message: "Cannot edit completed application",
          });
        }
        const allowedUpdates = {
          ...validation.data,
          updatedAt: new Date().toISOString(),
        };
        const update = await updatePendingApplication({
          id,
          userEmail: req.tokenEmail,
          updates: allowedUpdates,
          applicationsCollection,
        });
        if (update.statusCode) {
          return res.status(update.statusCode).send({
            success: false,
            message: update.message,
          });
        }

        return res.send({
          success: true,
          data: update.result,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error updating application",
        });
      }
    });

    // add review endpoint
    app.post("/reviews", verifyJWT, verifyStudent, async (req, res) => {
      try {
        const review = req.body;
        if (!ObjectId.isValid(review.scholarshipId)) {
          return res.status(400).send({
            success: false,
            message: "A valid scholarshipId is required",
          });
        }
        const ratingPoint = Number(review.ratingPoint);
        if (!Number.isInteger(ratingPoint) || ratingPoint < 1 || ratingPoint > 5) {
          return res.status(400).send({
            success: false,
            message: "Rating must be an integer between 1 and 5",
          });
        }
        if (
          typeof review.reviewComment !== "string" ||
          !review.reviewComment.trim() ||
          review.reviewComment.trim().length > 2000
        ) {
          return res.status(400).send({
            success: false,
            message: "Review comment must contain 1 to 2000 characters",
          });
        }
        const existingReview = await reviewsCollection.findOne({
          scholarshipId: new ObjectId(review.scholarshipId),
          userEmail: req.tokenEmail,
        });
        if (existingReview) {
          await updateScholarshipReviewStats({
            scholarshipId: new ObjectId(review.scholarshipId),
            reviewsCollection,
            scholarshipsCollection,
          });
          return res.status(400).send({
            success: false,
            message: "You have already reviewed this scholarship",
          });
        }
        const application = await findCompletedPaidApplication({
          scholarshipId: new ObjectId(review.scholarshipId),
          userEmail: req.tokenEmail,
          applicationsCollection,
        });
        if (!application) {
          return res.status(403).send({
            success: false,
            message:
              "You can only review scholarships with completed, paid applications",
          });
        }
        const scholarship = await scholarshipsCollection.findOne({
          _id: new ObjectId(review.scholarshipId),
        });

        if (!scholarship) {
          return res.status(404).send({
            success: false,
            message: "Scholarship not found",
          });
        }
        const reviewer = await usersCollection.findOne(
          { email: req.tokenEmail },
          { projection: { name: 1, image: 1 } },
        );
        const reviewerIdentity = getReviewIdentity({
          user: reviewer,
          tokenName: req.tokenName,
          userEmail: req.tokenEmail,
        });

        const reviewData = {
          scholarshipId: new ObjectId(review.scholarshipId),
          applicationId: application._id,
          universityId: application.universityId,
          scholarshipName: scholarship.scholarshipName,
          universityName: application.universityName,
          ...reviewerIdentity,
          userEmail: req.tokenEmail,
          ratingPoint,
          reviewComment: review.reviewComment.trim(),
          status: "published",
          reviewDate: new Date(),
          createdAt: new Date(),
          helpfulCount: 0,
          reportCount: 0,
        };
        const insertedReview = await insertReviewOnce({
          review: reviewData,
          reviewsCollection,
        });
        if (!insertedReview.created) {
          await updateScholarshipReviewStats({
            scholarshipId: new ObjectId(review.scholarshipId),
            reviewsCollection,
            scholarshipsCollection,
          });
          return res.status(409).send({
            success: false,
            message: "You have already reviewed this scholarship",
          });
        }

        await updateScholarshipReviewStats({
          scholarshipId: new ObjectId(review.scholarshipId),
          reviewsCollection,
          scholarshipsCollection,
        });
        res.send({
          success: true,
          message: "Review submitted successfully",
          data: {
            insertedId: insertedReview.result.insertedId,
            review: reviewData,
          },
        });
      } catch (err) {
        console.error("REVIEW ERROR:", err);
        res.status(500).send({
          success: false,
          error: "Internal server error",
        });
      }
    });

    //get users by review
    app.get("/my-reviews", verifyJWT, async (req, res) => {
      try {
        const email = req.tokenEmail;

        const reviews = await reviewsCollection
          .find({ userEmail: email })
          .sort({ reviewDate: -1 })
          .toArray();

        res.send({
          success: true,
          data: reviews,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error fetching user reviews",
        });
      }
    });

    //update review

    app.put("/reviews/:id", verifyJWT, verifyStudent, async (req, res) => {
      try {
        const { id } = req.params;
        const { ratingPoint, reviewComment } = req.body;
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid review ID",
          });
        }
        const review = await reviewsCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!review) {
          return res.status(404).send({
            success: false,
            message: "Review not found",
          });
        }
        if (review.userEmail !== req.tokenEmail) {
          return res.status(403).send({
            success: false,
            message: "You can only edit your own reviews",
          });
        }
        const updates = {};
        if (ratingPoint !== undefined) {
          const parsedRating = Number(ratingPoint);
          if (
            !Number.isInteger(parsedRating) ||
            parsedRating < 1 ||
            parsedRating > 5
          ) {
            return res.status(400).send({
              success: false,
              message: "Rating must be an integer between 1 and 5",
            });
          }
          updates.ratingPoint = parsedRating;
        }
        if (reviewComment !== undefined) {
          if (
            typeof reviewComment !== "string" ||
            !reviewComment.trim() ||
            reviewComment.trim().length > 2000
          ) {
            return res.status(400).send({
              success: false,
              message: "Review comment must contain 1 to 2000 characters",
            });
          }
          updates.reviewComment = reviewComment.trim();
        }
        if (Object.keys(updates).length === 0) {
          return res.status(400).send({
            success: false,
            message: "Provide a rating or review comment to update",
          });
        }
        updates.updatedAt = new Date();
        const update = await updateOwnedReview({
          id,
          userEmail: req.tokenEmail,
          updates,
          reviewsCollection,
        });
        if (update.statusCode) {
          return res.status(update.statusCode).send({
            success: false,
            message: update.message,
          });
        }
        if (updates.ratingPoint !== undefined) {
          await updateScholarshipReviewStats({
            scholarshipId: review.scholarshipId,
            reviewsCollection,
            scholarshipsCollection,
          });
        }
        return res.send({
          success: true,
          message: "Review updated successfully",
          data: update.result,
        });
      } catch (err) {
        console.error("Update review error:", err);
        res.status(500).send({
          success: false,
          message: "Error updating review",
        });
      }
    });
    //review delete

    app.delete("/reviews/:id", verifyJWT, verifyStudent, async (req, res) => {
      try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid review ID",
          });
        }
        const review = await reviewsCollection.findOne({
          _id: new ObjectId(id),
        });

        if (!review) {
          return res.status(404).send({
            success: false,
            message: "Review not found",
          });
        }
        if (review.userEmail !== req.tokenEmail) {
          return res.status(403).send({
            success: false,
            message: "You can only delete your own reviews",
          });
        }
        const deletion = await deleteOwnedReview({
          id,
          userEmail: req.tokenEmail,
          reviewsCollection,
        });
        if (deletion.statusCode) {
          return res.status(deletion.statusCode).send({
            success: false,
            message: deletion.message,
          });
        }
        await updateScholarshipReviewStats({
          scholarshipId: review.scholarshipId,
          reviewsCollection,
          scholarshipsCollection,
        });
        return res.send({
          success: true,
          message: "Review deleted successfully",
          data: deletion.result,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error deleting review",
        });
      }
    });

    //get all application for moderator
    app.get("/moderator/applications", verifyJWT,verifyModerator, async (req, res) => {
      try {
        // Verify user is moderator
        const user = await usersCollection.findOne({ email: req.tokenEmail });

        if (!user || user.role !== "moderator") {
          return res.status(403).send({
            success: false,
            message: "Access denied",
          });
        }

        const applications = await applicationsCollection
          .find({})
          .sort({ applicationDate: -1 })
          .toArray();

        res.send({
          success: true,
          data: applications,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error fetching applications",
        });
      }
    });

    // Update application feedback
    app.put(
      "/moderator/applications/:id/feedback",
      verifyJWT,
      verifyModerator,
      async (req, res) => {
        try {
          const { id } = req.params;
          const { feedback } = req.body;
          if (!ObjectId.isValid(id)) {
            return res.status(400).send({
              success: false,
              message: "Invalid application ID",
            });
          }
          const outcome = await updateApplicationFeedback({
            id,
            feedback,
            applicationsCollection,
          });
          if (outcome.statusCode) {
            return res.status(outcome.statusCode).send({
              success: false,
              message: outcome.message,
            });
          }

          return res.send({
            success: true,
            message: "Feedback updated",
            data: outcome.result,
          });
        } catch (err) {
          res.status(500).send({
            success: false,
            message: "Error updating feedback",
          });
        }
      },
    );

    // Update application status
    app.put(
      "/moderator/applications/:id/status",
      verifyJWT,verifyModerator,
      async (req, res) => {
        try {
          const { id } = req.params;
          const { applicationStatus } = req.body;
          if (!ObjectId.isValid(id)) {
            return res.status(400).send({
              success: false,
              message: "Invalid application ID",
            });
          }
          if (!["processing", "completed"].includes(applicationStatus)) {
            return res.status(400).send({
              success: false,
              message: "Status must be processing or completed",
            });
          }

          const update = await updatePaidApplicationStatus({
            id,
            applicationStatus,
            applicationsCollection,
          });
          if (update.statusCode) {
            return res.status(update.statusCode).send({
              success: false,
              message: update.message,
            });
          }

          res.send({
            success: true,
            message: "Status updated",
            data: update.result,
          });
        } catch (err) {
          res.status(500).send({
            success: false,
            message: "Error updating status",
          });
        }
      },
    );

    // Reject application
    app.put(
      "/moderator/applications/:id/reject",
      verifyJWT,verifyModerator,
      async (req, res) => {
        try {
          const { id } = req.params;
          if (!ObjectId.isValid(id)) {
            return res.status(400).send({
              success: false,
              message: "Invalid application ID",
            });
          }

          const rejection = await rejectApplication({
            id,
            applicationsCollection,
          });
          if (rejection.statusCode) {
            return res.status(rejection.statusCode).send({
              success: false,
              message: rejection.message,
            });
          }

          return res.send({
            success: true,
            message: "Application rejected",
            data: rejection.result,
          });
        } catch (err) {
          res.status(500).send({
            success: false,
            message: "Error rejecting application",
          });
        }
      },
    );

    //get all reviews
    app.get("/moderator/review", verifyJWT, verifyModerator,async (req, res) => {
      try {
        const user = await usersCollection.findOne({ email: req.tokenEmail });
        if (!user || user.role !== "moderator") {
          return res.status(403).send({
            success: false,
            message: "Access denied",
          });
        }
        const review = await reviewsCollection
          .find({})
          .sort({ reviewDate: -1 })
          .toArray();
        res.send({
          success: true,
          data: review,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error fetching reviews",
        });
      }
    });

    // Delete review
    app.delete("/moderator/reviews/:id", verifyJWT,verifyModerator, async (req, res) => {
      try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid review ID",
          });
        }
        const user = await usersCollection.findOne({ email: req.tokenEmail });

        if (!user || user.role !== "moderator") {
          return res.status(403).send({
            success: false,
            message: "Access denied",
          });
        }
        const review = await reviewsCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!review) {
          return res.status(404).send({
            success: false,
            message: "Review not found",
          });
        }
        const deletion = await deleteReviewById({
          id,
          reviewsCollection,
        });
        if (deletion.statusCode) {
          return res.status(deletion.statusCode).send({
            success: false,
            message: deletion.message,
          });
        }
        await updateScholarshipReviewStats({
          scholarshipId: review.scholarshipId,
          reviewsCollection,
          scholarshipsCollection,
        });
        return res.send({
          success: true,
          data: deletion.result,
        });
      } catch (err) {
        res.status(500).send({
          success: false,
          message: "Error deleting review",
        });
      }
    });
    // get review by scholarship id
    app.get("/reviews/:scholarshipId", async (req, res) => {
      try {
        const { scholarshipId } = req.params;

        // Validate ObjectId
        if (!ObjectId.isValid(scholarshipId)) {
          return res.status(400).send({
            success: false,
            message: "Invalid scholarship ID",
          });
        }

        const reviews = await findPublicScholarshipReviews(
          new ObjectId(scholarshipId),
          reviewsCollection,
        );

        return res.send({
          success: true,
          data: reviews,
        });
      } catch (err) {
        console.error("Error fetching scholarship reviews:", err);
        res.status(500).send({
          success: false,
          error: "Error fetching reviews",
        });
      }
    });
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!",
    );
  } finally {
    // Ensures that the client will close when you finish/error
  }
}
run()
  .then(() => {
    app.listen(port, () => {
      console.log(`🚀 Server running on port ${port}`);
    });
  })
  .catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello from Server..");
});


module.exports = app;