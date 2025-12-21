// services/appwrite.js
import { Client, Account, Databases } from 'react-native-appwrite';

export const client = new Client();

client
    .setEndpoint("https://sgp.cloud.appwrite.io/v1") 
    .setProject('6915134600111f771b96')
    .setPlatform('dev.capstone.scholarconnect');

export const account = new Account(client);
export const databases = new Databases(client);