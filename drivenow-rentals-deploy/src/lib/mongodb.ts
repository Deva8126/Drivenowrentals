import { Db, MongoClient, Document } from "mongodb";
import {
  INITIAL_BOOKINGS,
  INITIAL_CARS,
  INITIAL_REVIEWS,
  INITIAL_USERS,
} from "@/data/mockData";
import { Booking, Car, Review, User } from "@/types";

export interface OtpDocument {
  email: string;
  otp: string;
  expiresAt: string;
  createdAt: string;
}

declare global {
  var __driveNowMongoClientPromise: Promise<MongoClient> | undefined;
  var __driveNowMongoSeedPromise: Promise<void> | undefined;
}

export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return false;
  if (
    uri.includes("<username>") ||
    uri.includes("<password>") ||
    uri.includes("your-cluster") ||
    uri.includes("your_mongodb_uri")
  ) {
    return false;
  }
  return uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://");
}

export function getMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || "drivenow_rentals";
}

async function getClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not configured.");
  }

  if (!globalThis.__driveNowMongoClientPromise) {
    const client = new MongoClient(uri);
    globalThis.__driveNowMongoClientPromise = client.connect().catch((err) => {
      globalThis.__driveNowMongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis.__driveNowMongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await getClient();
  return client.db(getMongoDbName());
}

export async function ensureMongoSeeded(db: Db): Promise<void> {
  if (!globalThis.__driveNowMongoSeedPromise) {
    globalThis.__driveNowMongoSeedPromise = (async () => {
      const usersCol = db.collection<User>("users");
      const carsCol = db.collection<Car>("cars");
      const bookingsCol = db.collection<Booking>("bookings");
      const reviewsCol = db.collection<Review>("reviews");
      const otpsCol = db.collection<OtpDocument>("otps");

      await Promise.all([
        usersCol.createIndex({ id: 1 }, { unique: true }),
        usersCol.createIndex({ email: 1 }, { unique: true }),
        carsCol.createIndex({ id: 1 }, { unique: true }),
        carsCol.createIndex({ owner_id: 1 }),
        carsCol.createIndex({ location: 1 }),
        carsCol.createIndex({ brand: 1 }),
        bookingsCol.createIndex({ id: 1 }, { unique: true }),
        bookingsCol.createIndex({ booking_code: 1 }, { unique: true }),
        bookingsCol.createIndex({ car_id: 1 }),
        bookingsCol.createIndex({ user_id: 1 }),
        reviewsCol.createIndex({ id: 1 }, { unique: true }),
        reviewsCol.createIndex({ car_id: 1 }),
        otpsCol.createIndex({ email: 1 }),
      ]);

      const [userCount, carCount] = await Promise.all([
        usersCol.countDocuments(),
        carsCol.countDocuments(),
      ]);

      if (userCount === 0 && INITIAL_USERS.length > 0) {
        await usersCol.insertMany(INITIAL_USERS);
      }
      if (carCount === 0 && INITIAL_CARS.length > 0) {
        await carsCol.insertMany(INITIAL_CARS);
      }

      const [bookingCount, reviewCount] = await Promise.all([
        bookingsCol.countDocuments(),
        reviewsCol.countDocuments(),
      ]);

      if (bookingCount === 0 && INITIAL_BOOKINGS.length > 0) {
        await bookingsCol.insertMany(INITIAL_BOOKINGS);
      }
      if (reviewCount === 0 && INITIAL_REVIEWS.length > 0) {
        await reviewsCol.insertMany(INITIAL_REVIEWS);
      }
    })().catch((err) => {
      globalThis.__driveNowMongoSeedPromise = undefined;
      throw err;
    });
  }

  return globalThis.__driveNowMongoSeedPromise;
}

export function stripMongoId<T extends Document>(doc: T): Omit<T, "_id"> {
  const { _id, ...rest } = doc;
  void _id;
  return rest;
}
