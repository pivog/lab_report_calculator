FROM httpd:2.4

# Enable required Apache modules
RUN sed -i \
    -e 's/^#\(LoadModule ssl_module modules\/mod_ssl.so\)/\1/' \
    -e 's/^#\(LoadModule socache_shmcb_module modules\/mod_socache_shmcb.so\)/\1/' \
    -e 's/^#\(LoadModule rewrite_module modules\/mod_rewrite.so\)/\1/' \
    /usr/local/apache2/conf/httpd.conf

# Copy custom configuration
COPY ./apache/httpd.conf /usr/local/apache2/conf/httpd.conf

# Expose ports
EXPOSE 80 443
