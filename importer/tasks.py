from celery_app import app
import pymongo
import json
from datetime import datetime
import os

@app.task
def import_products(file_path='./products.json'):
    # Making Connection
    myclient = pymongo.MongoClient("mongodb://root:example@mongo:27017/")
    # database 
    db = myclient["prawler_db"]
    # Created or Switched to collection 
    Collection = db["products"]
    # Loading or Opening the file
    with open(file_path) as file:
        file_data = json.load(file)
    # Inserting the data in the collection
    try:
        if isinstance(file_data, list):
            Collection.insert_many(file_data)  
        else:
            Collection.insert_one(file_data)
        print("Data imported successfully")
        # Renaming the file after import
        current_time = datetime.today().strftime('%Y-%m-%dT%H:%M:%S.%f')
        newname = '/app/products/'+'products-'+current_time+'.json'
        os.rename(file_path, newname)
    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        myclient.close()
        print("Connection closed")
    return "Import task completed"