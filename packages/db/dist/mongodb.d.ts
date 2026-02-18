import mongoose from 'mongoose';
declare global {
    var mongoose: {
        conn: mongoose.Connection | null;
        promise: Promise<mongoose.Connection> | null;
    } | undefined;
}
export declare function connectToDatabase(): Promise<mongoose.Connection>;
export default connectToDatabase;
