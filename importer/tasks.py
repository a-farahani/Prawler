from celery_app import app
import pymongo
import json
from datetime import datetime
import os
import logging

logger = logging.getLogger(__name__)

MONGO_URI = os.environ.get('MONGO_URI', 'mongodb://root:example@mongo:27017')
DB_NAME = os.environ.get('DB_NAME', 'prawler_db')


@app.task(bind=True)
def import_products(self, file_path='/app/products/products.json'):
    """Imports products JSON into MongoDB and renames the file with a timestamp.

    Args:
        file_path: absolute path to products.json
    Returns:
        str: status message
    """
    if not os.path.isabs(file_path):
        logger.warning('file_path is not absolute, resolving relative to /app/products', extra={'file_path': file_path})
        file_path = os.path.join('/app/products', file_path)

    if not os.path.exists(file_path):
        logger.error('products file not found', extra={'file_path': file_path})
        raise FileNotFoundError(f'Products file not found: {file_path}')

    client = pymongo.MongoClient(MONGO_URI)
    try:
        db = client[DB_NAME]
        collection = db['products']

        with open(file_path, 'r', encoding='utf-8') as fh:
            file_data = json.load(fh)

        if isinstance(file_data, list):
            if file_data:
                collection.insert_many(file_data)
            else:
                logger.info('products file is empty, nothing to insert')
        else:
            collection.insert_one(file_data)

        logger.info('data imported successfully', extra={'file': file_path})

        # Safely rename file
        current_time = datetime.today().strftime('%Y-%m-%dT%H-%M-%S.%fZ')
        dir_name = os.path.dirname(file_path)
        newname = os.path.join(dir_name, f'products-{current_time}.json')
        os.replace(file_path, newname)
        logger.info('renamed source file', extra={'new_name': newname})

        return 'Import task completed'
    except Exception as e:
        logger.exception('import failed')
        raise
    finally:
        client.close()
        logger.debug('mongo connection closed')